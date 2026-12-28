"""Account mail service: local Pickup preview + Resend outbox with Fernet encryption."""
from __future__ import annotations

import base64
import hashlib
import ipaddress
import json
import logging
import threading
import uuid
from datetime import timedelta
from email.utils import parseaddr
from pathlib import Path
from typing import Any
from urllib.parse import quote, urlparse

import requests
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings

from klingo.auth_service import has_control_char, is_hex64
from klingo.db import db_to_dt, dt_to_db, dt_to_iso, get_db, utc_now

logger = logging.getLogger("klingo.mail")
_pickup_lock = threading.Lock()


class AccountMailError(Exception):
    """Raised when mail cannot be queued or saved."""


def _fernet() -> Fernet:
    digest = hashlib.sha256(f"klingo-mail-outbox:{settings.SECRET_KEY}".encode("utf-8")).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def _mail_mode() -> str:
    return (getattr(settings, "KLINGO_MAIL_MODE", "Disabled") or "Disabled").strip()


def is_local_host(host: str) -> bool:
    if not host:
        return False
    lowered = host.lower().strip("[]")
    if lowered in ("localhost", "testserver"):
        return True
    try:
        return ipaddress.ip_address(lowered).is_loopback
    except ValueError:
        return False


def is_preview_enabled() -> bool:
    return bool(settings.DEBUG) and _mail_mode().lower() == "pickup"


def _valid_address(value: str | None, allow_display_name: bool = False) -> bool:
    if not isinstance(value, str) or not value or len(value) > 320 or has_control_char(value):
        return False
    _, addr = parseaddr(value)
    if "@" not in addr:
        return False
    _, domain = addr.rsplit("@", 1)
    if "." not in domain:
        return False
    return True if allow_display_name else (addr == value)


def base_origin() -> str | None:
    raw = (getattr(settings, "KLINGO_MAIL_PUBLIC_BASE_URL", "") or "").strip()
    if not raw:
        return None
    parsed = urlparse(raw)
    if parsed.username or parsed.password or parsed.query or parsed.fragment:
        return None
    if parsed.path not in ("", "/"):
        return None
    host = parsed.hostname or ""
    if is_preview_enabled():
        if parsed.scheme in ("http", "https") and is_local_host(host):
            return f"{parsed.scheme}://{parsed.netloc}"
        return None
    if (
        parsed.scheme == "https"
        and host
        and not is_local_host(host)
        and "." in host
        and not host.lower().endswith((".invalid", ".localhost", ".local"))
    ):
        return f"{parsed.scheme}://{parsed.netloc}"
    return None


def is_mail_ready() -> bool:
    if base_origin() is None:
        return False
    if is_preview_enabled():
        return True
    if _mail_mode().lower() == "resend":
        from_addr = getattr(settings, "KLINGO_MAIL_FROM", "")
        api_key = getattr(settings, "KLINGO_MAIL_RESEND_API_KEY", "") or ""
        return (
            _valid_address(from_addr, allow_display_name=True)
            and len(api_key) > 10
            and not any(ch.isspace() or ord(ch) < 32 for ch in api_key)
        )
    return False


def build_action_link(route: str, token: str) -> str:
    origin = base_origin()
    if not is_mail_ready() or origin is None or route not in ("verify-email", "reset-password") or not is_hex64(token):
        raise AccountMailError("메일 발송 설정을 확인해 주세요.")
    return f"{origin}/#{route}?token={quote(token, safe='')}"


def _preview_folder() -> Path:
    return Path(settings.APP_DATA_DIR) / "mail-preview"


def _valid_action_fragment(fragment: str) -> bool:
    for prefix in ("verify-email?token=", "reset-password?token="):
        if fragment.startswith(prefix):
            return is_hex64(fragment[len(prefix):])
    return False


def send_account_mail(email: str, subject: str, text: str, action_url: str) -> None:
    origin = base_origin()
    parsed = urlparse(action_url)
    action_origin = f"{parsed.scheme}://{parsed.netloc}" if parsed.scheme and parsed.netloc else ""
    if (
        not is_mail_ready()
        or origin is None
        or not _valid_address(email)
        or not subject.strip()
        or len(subject) > 200
        or has_control_char(subject)
        or action_origin != origin
        or parsed.username
        or parsed.password
        or parsed.path != "/"
        or parsed.query
        or not _valid_action_fragment(parsed.fragment)
    ):
        raise AccountMailError("메일 발송 설정을 확인해 주세요.")

    mail_id = uuid.uuid4().hex
    now = utc_now()

    if is_preview_enabled():
        with _pickup_lock:
            try:
                folder = _preview_folder()
                folder.mkdir(parents=True, exist_ok=True)
                stamp = now.strftime("%Y%m%d%H%M%S%f")
                target = folder / f"{stamp}-{mail_id}.json"
                payload = {
                    "id": mail_id,
                    "to": email,
                    "subject": subject,
                    "text": text,
                    "actionUrl": action_url,
                    "createdAt": dt_to_iso(now),
                }
                tmp = target.with_suffix(".json.tmp")
                tmp.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
                tmp.replace(target)
                files = sorted(folder.glob("*.json"), reverse=True)
                for old in files[100:]:
                    try:
                        old.unlink()
                    except OSError:
                        pass
            except OSError as exc:
                raise AccountMailError("개발용 메일함에 저장하지 못했어요. 서버의 파일 권한을 확인해 주세요.") from exc
        return

    envelope = {
        "from": getattr(settings, "KLINGO_MAIL_FROM", ""),
        "to": email,
        "subject": subject,
        "text": text,
        "actionUrl": action_url,
    }
    encrypted = _fernet().encrypt(json.dumps(envelope, ensure_ascii=False).encode("utf-8")).decode("ascii")
    ttl_minutes = 14 if parsed.fragment.startswith("reset-password?") else 29
    expires = now + timedelta(minutes=ttl_minutes)
    try:
        with get_db() as db:
            db.execute(
                "INSERT INTO AccountMailOutbox (Id, Payload, Attempts, NextAttemptUtc, ExpiresAtUtc) "
                "VALUES (%s, %s, 0, %s, %s)",
                (mail_id, encrypted, dt_to_db(now, db.is_mysql), dt_to_db(expires, db.is_mysql)),
            ).close()
    except Exception as exc:
        raise AccountMailError("메일 요청을 저장하지 못했어요. 잠시 후 다시 요청해 주세요.") from exc


def list_preview_messages() -> list[dict[str, Any]]:
    if not is_preview_enabled():
        return []
    with _pickup_lock:
        folder = _preview_folder()
        if not folder.exists():
            return []
        messages: list[dict[str, Any]] = []
        for file in sorted(folder.glob("*.json"), reverse=True)[:10]:
            try:
                data = json.loads(file.read_text(encoding="utf-8"))
                if isinstance(data, dict):
                    messages.append(data)
            except (OSError, ValueError):
                continue
        return messages


def process_next_outbox_mail() -> bool:
    """Process one pending outbox item via Resend API."""
    if is_preview_enabled() or not is_mail_ready():
        return False

    now = utc_now()
    mail_row = None
    with get_db() as db:
        lock_clause = " FOR UPDATE SKIP LOCKED" if db.is_mysql else ""
        row = db.fetchone(
            "SELECT Id, Payload, Attempts, ExpiresAtUtc FROM AccountMailOutbox "
            "WHERE Payload IS NOT NULL AND SentAtUtc IS NULL AND NextAttemptUtc <= %s "
            "AND (LockedUntilUtc IS NULL OR LockedUntilUtc < %s) "
            f"ORDER BY NextAttemptUtc LIMIT 1{lock_clause}",
            (dt_to_db(now, db.is_mysql), dt_to_db(now, db.is_mysql)),
        )
        if row:
            mail_id, payload_enc, attempts, expires_raw = row
            next_attempt_num = int(attempts) + 1
            lock_until = now + timedelta(minutes=2)
            db.execute(
                "UPDATE AccountMailOutbox SET Attempts = %s, LockedUntilUtc = %s WHERE Id = %s",
                (next_attempt_num, dt_to_db(lock_until, db.is_mysql), mail_id),
            ).close()
            mail_row = (str(mail_id), str(payload_enc), next_attempt_num, db_to_dt(expires_raw) or now)

    if mail_row is None:
        return False

    mail_id, payload_enc, attempt, expires_at = mail_row
    if expires_at <= utc_now() or attempt > 5:
        _finish_outbox(mail_id, attempt, delivered=False, terminal=True)
        return True

    delivered = False
    permanent = False
    try:
        envelope = json.loads(_fernet().decrypt(payload_enc.encode("ascii")).decode("utf-8"))
        resp = requests.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {getattr(settings, 'KLINGO_MAIL_RESEND_API_KEY', '')}",
                "Idempotency-Key": f"klingo-account/{mail_id}",
            },
            json={
                "from": envelope["from"],
                "to": [envelope["to"]],
                "subject": envelope["subject"],
                "text": f"{envelope['text']}\n\n{envelope['actionUrl']}",
            },
            timeout=30,
            allow_redirects=False,
        )
        delivered = resp.ok
        permanent = 400 <= resp.status_code < 500 and resp.status_code not in (408, 409, 429)
        if not delivered:
            logger.warning("Account mail provider rejected an attempt (%s).", resp.status_code)
    except (requests.RequestException, InvalidToken, ValueError, KeyError) as exc:
        logger.warning("Account mail delivery attempt failed (%s).", type(exc).__name__)

    terminal = permanent or attempt >= 5 or expires_at <= utc_now()
    _finish_outbox(mail_id, attempt, delivered=delivered, terminal=terminal)
    return True


def _finish_outbox(mail_id: str, attempt: int, delivered: bool, terminal: bool) -> None:
    now = utc_now()
    backoff_seconds = 10 * (3 ** min(attempt - 1, 4))
    next_try = now + timedelta(seconds=backoff_seconds)
    with get_db() as db:
        if delivered:
            db.execute(
                "UPDATE AccountMailOutbox SET Payload = NULL, SentAtUtc = %s, LockedUntilUtc = NULL "
                "WHERE Id = %s AND Attempts = %s",
                (dt_to_db(now, db.is_mysql), mail_id, attempt),
            ).close()
        elif terminal:
            db.execute(
                "UPDATE AccountMailOutbox SET Payload = NULL, LockedUntilUtc = NULL "
                "WHERE Id = %s AND Attempts = %s",
                (mail_id, attempt),
            ).close()
        else:
            db.execute(
                "UPDATE AccountMailOutbox SET NextAttemptUtc = %s, LockedUntilUtc = NULL "
                "WHERE Id = %s AND Attempts = %s",
                (dt_to_db(next_try, db.is_mysql), mail_id, attempt),
            ).close()
