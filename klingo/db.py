"""Dual database adapter: PyMySQL (matching database.sql) + SQLite fallback for local/test."""
from __future__ import annotations

import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pymysql
from django.conf import settings


class DatabaseUnavailableError(Exception):
    """Raised when MySQL or SQLite operations fail."""


SQLITE_SCHEMA = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS AppUser (
    Id TEXT PRIMARY KEY,
    Email TEXT NOT NULL,
    NormalizedEmail TEXT NOT NULL UNIQUE,
    DisplayName TEXT NOT NULL,
    PasswordHash TEXT NOT NULL,
    FailedLogins INTEGER NOT NULL DEFAULT 0,
    LockoutEndUtc TEXT NULL,
    CreatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS AuthSession (
    Id TEXT PRIMARY KEY,
    UserId TEXT NOT NULL,
    ExpiresAt TEXT NOT NULL,
    FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_authsession_user ON AuthSession(UserId);
CREATE INDEX IF NOT EXISTS ix_authsession_expiry ON AuthSession(ExpiresAt);

CREATE TABLE IF NOT EXISTS MemberEmailVerification (
    UserId TEXT PRIMARY KEY,
    ConfirmedAtUtc TEXT NOT NULL,
    FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS AccountActionToken (
    TokenHash TEXT PRIMARY KEY,
    UserId TEXT NOT NULL,
    Purpose TEXT NOT NULL CHECK (Purpose IN ('verify', 'reset')),
    CreatedAtUtc TEXT NOT NULL,
    ExpiresAtUtc TEXT NOT NULL,
    UNIQUE (UserId, Purpose),
    FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_action_expiry ON AccountActionToken(ExpiresAtUtc);

CREATE TABLE IF NOT EXISTS AccountMailOutbox (
    Id TEXT PRIMARY KEY,
    Payload TEXT NULL,
    Attempts INTEGER NOT NULL DEFAULT 0,
    NextAttemptUtc TEXT NOT NULL,
    LockedUntilUtc TEXT NULL,
    ExpiresAtUtc TEXT NOT NULL,
    SentAtUtc TEXT NULL
);
CREATE INDEX IF NOT EXISTS ix_mail_due ON AccountMailOutbox(NextAttemptUtc);

CREATE TABLE IF NOT EXISTS MemberPracticeAttempt (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    UserId TEXT NOT NULL,
    RequestId TEXT NOT NULL,
    LessonId TEXT NOT NULL,
    TaskId TEXT NOT NULL,
    Type TEXT NOT NULL CHECK (Type IN ('dictation', 'writing')),
    AnswerJson TEXT NOT NULL,
    FeedbackJson TEXT NOT NULL,
    Score INTEGER NULL CHECK (Score IS NULL OR (Score >= 0 AND Score <= 100)),
    CreatedAt TEXT NOT NULL,
    UNIQUE (UserId, RequestId),
    FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_member_attempt_history ON MemberPracticeAttempt(UserId, Id);
CREATE INDEX IF NOT EXISTS ix_member_attempt_first ON MemberPracticeAttempt(UserId, LessonId, TaskId, Id);

CREATE TABLE IF NOT EXISTS MemberSavedExpressions (
    UserId TEXT NOT NULL,
    SegmentId INTEGER NOT NULL,
    CreatedAt TEXT NOT NULL,
    PRIMARY KEY (UserId, SegmentId),
    FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS MemberLearningProgress (
    UserId TEXT NOT NULL,
    ContentId INTEGER NOT NULL,
    LastScore INTEGER NOT NULL CHECK (LastScore >= 0 AND LastScore <= 100),
    CompletedAt TEXT NOT NULL,
    PRIMARY KEY (UserId, ContentId),
    FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS MemberDailyWords (
    UserId TEXT NOT NULL,
    Day TEXT NOT NULL,
    Word TEXT NOT NULL,
    CreatedAt TEXT NOT NULL,
    PRIMARY KEY (UserId, Day, Word),
    FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS MemberDailyReminder (
    DeviceId TEXT PRIMARY KEY,
    UserId TEXT NOT NULL,
    Revision TEXT NOT NULL,
    Endpoint TEXT NOT NULL,
    P256Dh TEXT NOT NULL,
    AuthKey TEXT NOT NULL,
    LocalTime TEXT NOT NULL,
    Zone TEXT NOT NULL,
    DueUtc TEXT NOT NULL,
    FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_member_reminder_due ON MemberDailyReminder(DueUtc);
CREATE INDEX IF NOT EXISTS ix_member_reminder_user ON MemberDailyReminder(UserId);
"""

_sqlite_initialized: set[str] = set()
_sqlite_lock = threading.Lock()


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def dt_to_db(dt: datetime | None, is_mysql: bool) -> Any:
    if dt is None:
        return None
    if dt.tzinfo is not None:
        dt = dt.astimezone(timezone.utc)
    else:
        dt = dt.replace(tzinfo=timezone.utc)
    if is_mysql:
        return dt.replace(tzinfo=None)
    return dt.strftime("%Y-%m-%d %H:%M:%S.%f")


def db_to_dt(value: Any) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)
    text = str(value).strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    for fmt in ("%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S.%f%z", "%Y-%m-%dT%H:%M:%S%z"):
        try:
            parsed = datetime.strptime(text, fmt)
            return parsed.replace(tzinfo=timezone.utc) if parsed.tzinfo is None else parsed.astimezone(timezone.utc)
        except ValueError:
            continue
    parsed = datetime.fromisoformat(text)
    return parsed.replace(tzinfo=timezone.utc) if parsed.tzinfo is None else parsed.astimezone(timezone.utc)


def dt_to_iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    else:
        dt = dt.astimezone(timezone.utc)
    return dt.isoformat().replace("+00:00", "Z")


def parse_mysql_connection_string(cs: str) -> dict[str, Any]:
    """Parse ADO.NET style MySQL connection string into PyMySQL kwargs."""
    params: dict[str, str] = {}
    for part in cs.split(";"):
        part = part.strip()
        if not part or "=" not in part:
            continue
        k, v = part.split("=", 1)
        params[k.strip().lower()] = v.strip()
    host = params.get("server") or params.get("host") or params.get("data source") or ""
    port = int(params.get("port", "3306"))
    database = params.get("database") or params.get("initial catalog") or "klingo"
    user = params.get("user id") or params.get("uid") or params.get("user") or ""
    password = params.get("password") or params.get("pwd") or ""
    return {
        "host": host,
        "port": port,
        "database": database,
        "user": user,
        "password": password,
        "charset": "utf8mb4",
        "autocommit": False,
    }


def mysql_config() -> dict[str, Any] | None:
    cs = getattr(settings, "KLINGO_MYSQL_CONNECTION", "")
    if cs and cs.strip():
        cfg = parse_mysql_connection_string(cs)
        if cfg["host"] and cfg["database"]:
            return cfg
    host = getattr(settings, "KLINGO_MYSQL_HOST", "")
    if host and host.strip():
        return {
            "host": host.strip(),
            "port": int(getattr(settings, "KLINGO_MYSQL_PORT", 3306)),
            "database": getattr(settings, "KLINGO_MYSQL_DATABASE", "klingo") or "klingo",
            "user": getattr(settings, "KLINGO_MYSQL_USER", ""),
            "password": getattr(settings, "KLINGO_MYSQL_PASSWORD", ""),
            "charset": "utf8mb4",
            "autocommit": False,
        }
    return None


def is_mysql_configured() -> bool:
    return mysql_config() is not None


def sqlite_path() -> str:
    db_name = settings.DATABASES["default"]["NAME"]
    return str(db_name)


def ensure_sqlite_schema(path: str) -> None:
    if path == ":memory:":
        return
    with _sqlite_lock:
        if path in _sqlite_initialized:
            return
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(path, timeout=15)
        try:
            conn.executescript(SQLITE_SCHEMA)
            conn.commit()
        finally:
            conn.close()
        _sqlite_initialized.add(path)


def reset_sqlite_cache() -> None:
    with _sqlite_lock:
        _sqlite_initialized.clear()


class DBConnection:
    """Thin wrapper normalizing PyMySQL and sqlite3 cursor execution."""

    def __init__(self, conn: Any, is_mysql: bool):
        self.conn = conn
        self.is_mysql = is_mysql

    def _adapt_sql(self, sql: str) -> str:
        if self.is_mysql:
            return sql
        return sql.replace("%s", "?")

    def execute(self, sql: str, params: tuple[Any, ...] = ()) -> Any:
        adapted = self._adapt_sql(sql)
        cur = self.conn.cursor()
        try:
            cur.execute(adapted, params)
            return cur
        except (pymysql.MySQLError, sqlite3.Error) as exc:
            cur.close()
            raise exc

    def fetchone(self, sql: str, params: tuple[Any, ...] = ()) -> tuple[Any, ...] | None:
        cur = self.execute(sql, params)
        try:
            return cur.fetchone()
        finally:
            cur.close()

    def fetchall(self, sql: str, params: tuple[Any, ...] = ()) -> list[tuple[Any, ...]]:
        cur = self.execute(sql, params)
        try:
            return list(cur.fetchall())
        finally:
            cur.close()

    def commit(self) -> None:
        self.conn.commit()

    def rollback(self) -> None:
        self.conn.rollback()


@contextmanager
def get_db():
    cfg = mysql_config()
    if cfg is not None:
        try:
            raw = pymysql.connect(**cfg)
        except pymysql.MySQLError as exc:
            raise DatabaseUnavailableError(str(exc)) from exc
        db = DBConnection(raw, is_mysql=True)
        try:
            yield db
            db.commit()
        except pymysql.MySQLError as exc:
            try:
                db.rollback()
            except Exception:
                pass
            raise DatabaseUnavailableError(str(exc)) from exc
        except Exception:
            try:
                db.rollback()
            except Exception:
                pass
            raise
        finally:
            raw.close()
    else:
        path = sqlite_path()
        ensure_sqlite_schema(path)
        try:
            raw = sqlite3.connect(path, timeout=15)
            raw.execute("PRAGMA foreign_keys = ON")
        except sqlite3.Error as exc:
            raise DatabaseUnavailableError(str(exc)) from exc
        db = DBConnection(raw, is_mysql=False)
        try:
            yield db
            db.commit()
        except sqlite3.Error as exc:
            try:
                db.rollback()
            except Exception:
                pass
            raise DatabaseUnavailableError(str(exc)) from exc
        except Exception:
            try:
                db.rollback()
            except Exception:
                pass
            raise
        finally:
            raw.close()
