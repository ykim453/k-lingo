"""Email verification and password reset token issuance & consumption."""
from __future__ import annotations

import logging
import secrets
from datetime import timedelta

from django.contrib.auth.hashers import make_password

from klingo.auth_service import Member, _MEMBER_COLUMNS, _row_to_member, hash_token, is_hex64
from klingo.db import db_to_dt, dt_to_db, get_db, utc_now
from klingo.mail_service import AccountMailError, build_action_link, send_account_mail

logger = logging.getLogger("klingo.recovery")

GENERIC_RECOVERY_MESSAGE = (
    "입력한 주소로 진행할 수 있는 계정이 있다면 안내 메일을 보내드려요. "
    "메일이 보이지 않으면 스팸함을 확인하고, 잠시 후 다시 요청해 주세요."
)
INVALID_TOKEN_ERROR = "유효하지 않거나 만료된 링크예요. 새 메일을 요청해 주세요."


def issue_action(email: str, purpose: str) -> tuple[Member, str] | None:
    if purpose not in ("verify", "reset"):
        raise ValueError("Unsupported purpose.")
    now = utc_now()
    normal = email.upper()
    token = secrets.token_hex(32).upper()
    token_hash = hash_token(token)
    expires = now + timedelta(minutes=30 if purpose == "verify" else 15)

    with get_db() as db:
        for_update = " FOR UPDATE" if db.is_mysql else ""
        row = db.fetchone(
            f"SELECT {_MEMBER_COLUMNS} FROM AppUser WHERE NormalizedEmail = %s{for_update}",
            (normal,),
        )
        if not row:
            return None
        member = _row_to_member(row)
        eligible = (not member.email_confirmed) if purpose == "verify" else member.email_confirmed
        if not eligible:
            return None

        recent = db.fetchone(
            "SELECT CreatedAtUtc FROM AccountActionToken WHERE UserId = %s AND Purpose = %s",
            (member.id, purpose),
        )
        if recent:
            created_at = db_to_dt(recent[0])
            if created_at and created_at > now - timedelta(minutes=1):
                return None

        if db.is_mysql:
            db.execute(
                "INSERT INTO AccountActionToken (TokenHash, UserId, Purpose, CreatedAtUtc, ExpiresAtUtc) "
                "VALUES (%s, %s, %s, %s, %s) "
                "ON DUPLICATE KEY UPDATE TokenHash = VALUES(TokenHash), CreatedAtUtc = VALUES(CreatedAtUtc), ExpiresAtUtc = VALUES(ExpiresAtUtc)",
                (token_hash, member.id, purpose, dt_to_db(now, True), dt_to_db(expires, True)),
            ).close()
        else:
            db.execute(
                "DELETE FROM AccountActionToken WHERE UserId = %s AND Purpose = %s",
                (member.id, purpose),
            ).close()
            db.execute(
                "INSERT INTO AccountActionToken (TokenHash, UserId, Purpose, CreatedAtUtc, ExpiresAtUtc) "
                "VALUES (%s, %s, %s, %s, %s)",
                (token_hash, member.id, purpose, dt_to_db(now, False), dt_to_db(expires, False)),
            ).close()
    return member, token


def deliver_action_mail(email: str, purpose: str) -> bool:
    issued = issue_action(email, purpose)
    if issued is None:
        return True
    member, token = issued
    verify = purpose == "verify"
    subject = "K-Lingo 이메일 인증" if verify else "K-Lingo 비밀번호 재설정"
    body = (
        "아래 링크에서 이메일 인증 버튼을 눌러 가입을 완료하세요. 링크는 30분 동안 한 번 사용할 수 있어요. 직접 요청하지 않았다면 이 메일을 무시하세요."
        if verify
        else "아래 링크에서 새 비밀번호를 설정하세요. 링크는 15분 동안 한 번 사용할 수 있어요. 변경하면 모든 기기의 기존 로그인이 종료됩니다. 직접 요청하지 않았다면 이 메일을 무시하세요."
    )
    route = "verify-email" if verify else "reset-password"
    try:
        send_account_mail(member.email, subject, body, build_action_link(route, token))
        return True
    except AccountMailError:
        logger.warning("Account email could not be queued; a resend may be requested.")
        return False


def consume_action(token: str | None, purpose: str, new_password: str | None = None) -> str | None:
    if not is_hex64(token) or purpose not in ("verify", "reset"):
        return None
    token_hash = hash_token(token)
    now = utc_now()
    new_hash = make_password(new_password, hasher="pbkdf2_sha256") if new_password is not None else None

    with get_db() as db:
        lookup = db.fetchone(
            "SELECT UserId FROM AccountActionToken WHERE TokenHash = %s AND Purpose = %s",
            (token_hash, purpose),
        )
        if not lookup:
            return None
        user_id = str(lookup[0])

        for_update = " FOR UPDATE" if db.is_mysql else ""
        member_row = db.fetchone(f"SELECT {_MEMBER_COLUMNS} FROM AppUser WHERE Id = %s{for_update}", (user_id,))
        if not member_row:
            return None
        member = _row_to_member(member_row)

        check_row = db.fetchone(
            f"SELECT ExpiresAtUtc FROM AccountActionToken WHERE TokenHash = %s AND UserId = %s AND Purpose = %s{for_update}",
            (token_hash, user_id, purpose),
        )
        if not check_row:
            return None
        expiry = db_to_dt(check_row[0])
        if expiry is None or expiry <= now:
            return None

        if purpose == "verify":
            if db.is_mysql:
                db.execute(
                    "INSERT IGNORE INTO MemberEmailVerification (UserId, ConfirmedAtUtc) VALUES (%s, %s)",
                    (user_id, dt_to_db(now, True)),
                ).close()
            else:
                db.execute(
                    "INSERT OR IGNORE INTO MemberEmailVerification (UserId, ConfirmedAtUtc) VALUES (%s, %s)",
                    (user_id, dt_to_db(now, False)),
                ).close()
            db.execute(
                "DELETE FROM AccountActionToken WHERE UserId = %s AND Purpose = 'verify'",
                (user_id,),
            ).close()
        else:
            if not member.email_confirmed or new_hash is None:
                return None
            db.execute(
                "UPDATE AppUser SET PasswordHash = %s, FailedLogins = 0, LockoutEndUtc = NULL WHERE Id = %s",
                (new_hash, user_id),
            ).close()
            db.execute("DELETE FROM AuthSession WHERE UserId = %s", (user_id,)).close()
            db.execute("DELETE FROM MemberDailyReminder WHERE UserId = %s", (user_id,)).close()
            db.execute("DELETE FROM AccountActionToken WHERE UserId = %s", (user_id,)).close()

    return user_id
