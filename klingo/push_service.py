"""Web Push (VAPID) daily reminder management and delivery."""
from __future__ import annotations

import base64
import logging
import re
import secrets
import uuid
from datetime import datetime, time, timedelta, timezone
from urllib.parse import urlparse
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.conf import settings
from django.http import HttpRequest, HttpResponse

from klingo.auth_service import hash_token, is_hex64
from klingo.db import db_to_dt, dt_to_db, get_db, utc_now

logger = logging.getLogger("klingo.push")

REMINDER_COOKIE_NAME = "klingo-reminder"
_TIME_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")


def is_push_configured() -> bool:
    return all(
        bool((getattr(settings, key, "") or "").strip())
        for key in ("KLINGO_PUSH_PUBLIC_KEY", "KLINGO_PUSH_PRIVATE_KEY", "KLINGO_PUSH_SUBJECT")
    )


def get_public_key() -> str | None:
    return getattr(settings, "KLINGO_PUSH_PUBLIC_KEY", None) if is_push_configured() else None


def generate_vapid_keys() -> dict[str, str]:
    """Generate a VAPID key pair using cryptography (uncompressed P-256 + raw private key)."""
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec

    private_key = ec.generate_private_key(ec.SECP256R1())
    pub_bytes = private_key.public_key().public_bytes(
        serialization.Encoding.X962,
        serialization.PublicFormat.UncompressedPoint,
    )
    priv_num = private_key.private_numbers().private_value
    priv_bytes = priv_num.to_bytes(32, "big")
    pub_b64 = base64.urlsafe_b64encode(pub_bytes).rstrip(b"=").decode("ascii")
    priv_b64 = base64.urlsafe_b64encode(priv_bytes).rstrip(b"=").decode("ascii")
    return {
        "KLINGO_PUSH_PUBLIC_KEY": pub_b64,
        "KLINGO_PUSH_PRIVATE_KEY": priv_b64,
    }


def valid_push_service(endpoint: str | None) -> bool:
    if not isinstance(endpoint, str) or len(endpoint) > 4096:
        return False
    parsed = urlparse(endpoint)
    if parsed.scheme != "https" or parsed.username or parsed.password:
        return False
    if parsed.port is not None and parsed.port != 443:
        return False
    host = (parsed.hostname or "").lower()
    return (
        host == "fcm.googleapis.com"
        or host.endswith(".push.services.mozilla.com")
        or host.endswith(".push.apple.com")
        or host.endswith(".notify.windows.com")
    )


def valid_push_key(value: str | None, expected_bytes: int) -> bool:
    if not isinstance(value, str) or not value or len(value) > 100:
        return False
    try:
        padded = value.replace("-", "+").replace("_", "/")
        padded += "=" * ((4 - len(padded) % 4) % 4)
        decoded = base64.b64decode(padded, validate=True)
        return len(decoded) == expected_bytes and (expected_bytes != 65 or decoded[0] == 4)
    except Exception:
        return False


def parse_local_time(value: str | None) -> time | None:
    if not isinstance(value, str):
        return None
    m = _TIME_RE.match(value)
    if not m:
        return None
    return time(int(m.group(1)), int(m.group(2)))


def parse_timezone(zone_name: str | None) -> ZoneInfo | None:
    if not isinstance(zone_name, str) or not zone_name or len(zone_name) > 128:
        return None
    try:
        return ZoneInfo(zone_name)
    except ZoneInfoNotFoundError:
        return None


def next_due_utc(now_utc: datetime, local_time: time, zone: ZoneInfo) -> datetime:
    local_now = now_utc.astimezone(zone)
    day = local_now.date()
    while True:
        candidate_local = datetime.combine(day, local_time, tzinfo=zone)
        candidate_utc = candidate_local.astimezone(timezone.utc)
        if candidate_utc > now_utc:
            return candidate_utc
        day += timedelta(days=1)


def get_device_key(request: HttpRequest, response: HttpResponse | None = None, create: bool = False) -> str | None:
    token = request.COOKIES.get(REMINDER_COOKIE_NAME)
    if not is_hex64(token):
        if not create or response is None:
            return None
        token = secrets.token_hex(32).upper()
        response.set_cookie(
            REMINDER_COOKIE_NAME,
            token,
            max_age=365 * 86400,
            httponly=True,
            samesite="Strict",
            secure=request.is_secure(),
            path="/",
        )
    return hash_token(token)


def upsert_reminder(
    device_id: str,
    user_id: str,
    endpoint: str,
    p256dh: str,
    auth_key: str,
    local_time_str: str,
    zone_name: str,
    due_utc: datetime,
) -> None:
    revision = uuid.uuid4().hex
    with get_db() as db:
        if db.is_mysql:
            db.execute(
                "INSERT INTO MemberDailyReminder "
                "(DeviceId, UserId, Revision, Endpoint, P256Dh, AuthKey, `LocalTime`, Zone, DueUtc) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) "
                "ON DUPLICATE KEY UPDATE UserId = VALUES(UserId), Revision = VALUES(Revision), "
                "Endpoint = VALUES(Endpoint), P256Dh = VALUES(P256Dh), AuthKey = VALUES(AuthKey), "
                "`LocalTime` = VALUES(`LocalTime`), Zone = VALUES(Zone), DueUtc = VALUES(DueUtc)",
                (device_id, user_id, revision, endpoint, p256dh, auth_key, local_time_str, zone_name, dt_to_db(due_utc, True)),
            ).close()
        else:
            db.execute(
                "INSERT INTO MemberDailyReminder "
                "(DeviceId, UserId, Revision, Endpoint, P256Dh, AuthKey, LocalTime, Zone, DueUtc) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) "
                "ON CONFLICT(DeviceId) DO UPDATE SET UserId = excluded.UserId, Revision = excluded.Revision, "
                "Endpoint = excluded.Endpoint, P256Dh = excluded.P256Dh, AuthKey = excluded.AuthKey, "
                "LocalTime = excluded.LocalTime, Zone = excluded.Zone, DueUtc = excluded.DueUtc",
                (device_id, user_id, revision, endpoint, p256dh, auth_key, local_time_str, zone_name, dt_to_db(due_utc, False)),
            ).close()


def remove_current_device(request: HttpRequest, user_id: str | None) -> None:
    if not user_id:
        return
    device_id = get_device_key(request, create=False)
    if not device_id:
        return
    with get_db() as db:
        db.execute(
            "DELETE FROM MemberDailyReminder WHERE DeviceId = %s AND UserId = %s",
            (device_id, user_id),
        ).close()


def send_due_reminders() -> int:
    """Deliver due web push notifications using pywebpush. Returns count sent."""
    if not is_push_configured():
        return 0
    from pywebpush import WebPushException, webpush

    now = utc_now()
    with get_db() as db:
        rows = db.fetchall(
            "SELECT DeviceId, Revision, Endpoint, P256Dh, AuthKey, LocalTime, Zone, DueUtc "
            "FROM MemberDailyReminder WHERE DueUtc <= %s ORDER BY DueUtc LIMIT 100",
            (dt_to_db(now, db.is_mysql),),
        )

    sent = 0
    vapid_private = getattr(settings, "KLINGO_PUSH_PRIVATE_KEY", "")
    vapid_claims = {"sub": getattr(settings, "KLINGO_PUSH_SUBJECT", "")}

    for row in rows:
        device_id, rev, endpoint, p256dh, auth_key, time_str, zone_name, due_raw = row
        zone = parse_timezone(str(zone_name))
        local_t = parse_local_time(str(time_str))
        if zone is None or local_t is None:
            continue
        now_item = utc_now()
        today_local = now_item.astimezone(zone)
        nxt = next_due_utc(now_item, local_t, zone)

        with get_db() as db:
            cur = db.execute(
                "UPDATE MemberDailyReminder SET DueUtc = %s WHERE DeviceId = %s AND Revision = %s AND DueUtc = %s",
                (dt_to_db(nxt, db.is_mysql), device_id, rev, due_raw),
            )
            claimed = cur.rowcount
            cur.close()
        if claimed == 0 or today_local.time() < local_t:
            continue

        try:
            webpush(
                subscription_info={
                    "endpoint": str(endpoint),
                    "keys": {"p256dh": str(p256dh), "auth": str(auth_key)},
                },
                data=today_local.strftime("%Y-%m-%d"),
                vapid_private_key=vapid_private,
                vapid_claims=vapid_claims,
                ttl=1800,
            )
            sent += 1
        except WebPushException as exc:
            status_code = getattr(getattr(exc, "response", None), "status_code", None)
            if status_code in (404, 410):
                with get_db() as db:
                    db.execute(
                        "DELETE FROM MemberDailyReminder WHERE DeviceId = %s AND Revision = %s",
                        (device_id, rev),
                    ).close()
            else:
                logger.warning("Push delivery failed (%s)", status_code or type(exc).__name__)
        except Exception as exc:
            logger.warning("Push delivery failed (%s)", type(exc).__name__)
    return sent
