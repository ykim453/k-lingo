"""Member authentication, PBKDF2-SHA256 password hashing, and session management."""
from __future__ import annotations

import hashlib
import hmac
import re
import secrets
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta
from email.utils import parseaddr
from typing import Any

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.signing import BadSignature, Signer
from django.http import HttpRequest, HttpResponse

from klingo.db import db_to_dt, dt_to_db, get_db, utc_now

MEMBER_COOKIE_NAME = "klingo-member"
CSRF_COOKIE_NAME = "klingo-csrf"
SESSION_DAYS = 7

_HEX64_RE = re.compile(r"^[0-9a-fA-F]{64}$")
_DUMMY_HASH = make_password(secrets.token_hex(32), hasher="pbkdf2_sha256")


@dataclass
class Member:
    id: str
    email: str
    normalized_email: str
    display_name: str
    password_hash: str
    failed_logins: int
    lockout_end_utc: datetime | None
    created_at: datetime
    email_confirmed: bool = False

    def to_public(self) -> dict[str, str]:
        return {
            "id": self.id,
            "email": self.email,
            "displayName": self.display_name,
        }


def has_control_char(text: str) -> bool:
    return any(ord(ch) < 32 or ord(ch) == 127 for ch in text)


def normalize_email(email: str | None) -> str | None:
    if not isinstance(email, str) or not email.strip() or len(email) > 254:
        return None
    cleaned = email.strip()
    if has_control_char(cleaned) or any(ch.isspace() for ch in cleaned):
        return None
    _, addr = parseaddr(cleaned)
    if addr != cleaned or "@" not in addr:
        return None
    local, domain = addr.rsplit("@", 1)
    if not local or "." not in domain or domain.startswith(".") or domain.endswith("."):
        return None
    return cleaned


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("ascii")).hexdigest().upper()


def is_hex64(value: str | None) -> bool:
    return isinstance(value, str) and bool(_HEX64_RE.match(value))


def _member_signer() -> Signer:
    return Signer(salt="klingo.member.session.v1")


def _csrf_signer() -> Signer:
    return Signer(salt="klingo.csrf.token.v1")


def set_member_cookie(response: HttpResponse, request: HttpRequest, user_id: str, session_token: str) -> None:
    signed = _member_signer().sign(f"{user_id}:{session_token}")
    response.set_cookie(
        MEMBER_COOKIE_NAME,
        signed,
        max_age=SESSION_DAYS * 86400,
        httponly=True,
        samesite="Strict",
        secure=request.is_secure(),
        path="/",
    )


def clear_member_cookie(response: HttpResponse) -> None:
    response.delete_cookie(MEMBER_COOKIE_NAME, path="/", samesite="Strict")


def read_member_cookie(request: HttpRequest) -> tuple[str, str] | None:
    raw = request.COOKIES.get(MEMBER_COOKIE_NAME)
    if not raw:
        return None
    try:
        unsigned = _member_signer().unsign(raw)
    except BadSignature:
        return None
    if ":" not in unsigned:
        return None
    user_id, session_token = unsigned.split(":", 1)
    if not user_id or not is_hex64(session_token):
        return None
    return user_id, session_token


def get_or_create_csrf_token(request: HttpRequest) -> tuple[str, str]:
    """Return (public_token, signed_cookie_value)."""
    raw = request.COOKIES.get(CSRF_COOKIE_NAME)
    if raw:
        try:
            token = _csrf_signer().unsign(raw)
            if is_hex64(token):
                return token, raw
        except BadSignature:
            pass
    token = secrets.token_hex(32)
    signed = _csrf_signer().sign(token)
    return token, signed


def set_csrf_cookie(response: HttpResponse, request: HttpRequest, signed_value: str) -> None:
    response.set_cookie(
        CSRF_COOKIE_NAME,
        signed_value,
        httponly=True,
        samesite="Strict",
        secure=request.is_secure(),
        path="/",
    )


def validate_csrf(request: HttpRequest) -> bool:
    cookie_val = request.COOKIES.get(CSRF_COOKIE_NAME)
    header_val = request.META.get("HTTP_X_CSRF_TOKEN", "")
    if not cookie_val or not header_val:
        return False
    try:
        expected = _csrf_signer().unsign(cookie_val)
    except BadSignature:
        return False
    return hmac.compare_digest(expected, header_val)


_MEMBER_COLUMNS = (
    "Id, Email, NormalizedEmail, DisplayName, PasswordHash, FailedLogins, LockoutEndUtc, CreatedAt, "
    "EXISTS(SELECT 1 FROM MemberEmailVerification v WHERE v.UserId = AppUser.Id) AS EmailConfirmed"
)


def _row_to_member(row: tuple[Any, ...]) -> Member:
    return Member(
        id=str(row[0]),
        email=str(row[1]),
        normalized_email=str(row[2]),
        display_name=str(row[3]),
        password_hash=str(row[4]),
        failed_logins=int(row[5]),
        lockout_end_utc=db_to_dt(row[6]),
        created_at=db_to_dt(row[7]) or utc_now(),
        email_confirmed=bool(row[8]),
    )


def find_member(user_id: str) -> Member | None:
    with get_db() as db:
        row = db.fetchone(f"SELECT {_MEMBER_COLUMNS} FROM AppUser WHERE Id = %s", (user_id,))
        return _row_to_member(row) if row else None


def create_member(email: str, display_name: str, password: str) -> Member | None:
    user_id = uuid.uuid4().hex
    normal = email.upper()
    pw_hash = make_password(password, hasher="pbkdf2_sha256")
    now = utc_now()
    with get_db() as db:
        existing = db.fetchone("SELECT 1 FROM AppUser WHERE NormalizedEmail = %s", (normal,))
        if existing:
            return None
        try:
            db.execute(
                "INSERT INTO AppUser (Id, Email, NormalizedEmail, DisplayName, PasswordHash, FailedLogins, LockoutEndUtc, CreatedAt) "
                "VALUES (%s, %s, %s, %s, %s, 0, NULL, %s)",
                (user_id, email, normal, display_name, pw_hash, dt_to_db(now, db.is_mysql)),
            ).close()
        except Exception:
            return None
    return Member(
        id=user_id,
        email=email,
        normalized_email=normal,
        display_name=display_name,
        password_hash=pw_hash,
        failed_logins=0,
        lockout_end_utc=None,
        created_at=now,
        email_confirmed=False,
    )


def authenticate_member(email: str, password: str) -> Member | None:
    normal = email.upper()
    now = utc_now()
    with get_db() as db:
        for_update = " FOR UPDATE" if db.is_mysql else ""
        row = db.fetchone(
            f"SELECT {_MEMBER_COLUMNS} FROM AppUser WHERE NormalizedEmail = %s{for_update}",
            (normal,),
        )
        if not row:
            check_password(password, _DUMMY_HASH)
            return None
        member = _row_to_member(row)
        ok = check_password(password, member.password_hash)
        if member.lockout_end_utc and member.lockout_end_utc > now:
            return None
        if not ok:
            failures = 1 if member.lockout_end_utc is not None else member.failed_logins + 1
            lockout = now + timedelta(minutes=15) if failures >= 5 else None
            db.execute(
                "UPDATE AppUser SET FailedLogins = %s, LockoutEndUtc = %s WHERE Id = %s",
                (failures, dt_to_db(lockout, db.is_mysql), member.id),
            ).close()
            return None
        db.execute(
            "UPDATE AppUser SET FailedLogins = 0, LockoutEndUtc = NULL WHERE Id = %s",
            (member.id,),
        ).close()
        member.failed_logins = 0
        member.lockout_end_utc = None
        return member


def create_session(member: Member) -> str | None:
    token = secrets.token_hex(32).upper()
    session_hash = hash_token(token)
    now = utc_now()
    expires = now + timedelta(days=SESSION_DAYS)
    with get_db() as db:
        for_update = " FOR UPDATE" if db.is_mysql else ""
        row = db.fetchone(f"SELECT {_MEMBER_COLUMNS} FROM AppUser WHERE Id = %s{for_update}", (member.id,))
        if not row:
            return None
        current = _row_to_member(row)
        if not current.email_confirmed or current.password_hash != member.password_hash:
            return None
        db.execute(
            "DELETE FROM AuthSession WHERE UserId = %s AND ExpiresAt <= %s",
            (member.id, dt_to_db(now, db.is_mysql)),
        ).close()
        db.execute(
            "INSERT INTO AuthSession (Id, UserId, ExpiresAt) VALUES (%s, %s, %s)",
            (session_hash, member.id, dt_to_db(expires, db.is_mysql)),
        ).close()
    return token


def is_valid_session(user_id: str, session_token: str) -> bool:
    if not is_hex64(session_token):
        return False
    session_hash = hash_token(session_token)
    now = utc_now()
    with get_db() as db:
        row = db.fetchone(
            "SELECT 1 FROM AuthSession s "
            "JOIN MemberEmailVerification v ON v.UserId = s.UserId "
            "WHERE s.Id = %s AND s.UserId = %s AND s.ExpiresAt > %s",
            (session_hash, user_id, dt_to_db(now, db.is_mysql)),
        )
        return row is not None


def revoke_session(session_token: str) -> None:
    if not session_token:
        return
    session_hash = hash_token(session_token)
    with get_db() as db:
        db.execute("DELETE FROM AuthSession WHERE Id = %s", (session_hash,)).close()
