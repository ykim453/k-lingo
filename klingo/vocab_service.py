"""Member daily vocabulary progress service."""
from __future__ import annotations

import re
import unicodedata
from datetime import date

from klingo.db import dt_to_db, get_db, utc_now

_DAY_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def is_valid_day(day: str | None) -> bool:
    if not isinstance(day, str) or not _DAY_RE.match(day):
        return False
    try:
        date.fromisoformat(day)
        return True
    except ValueError:
        return False


def read_daily_words(user_id: str, day: str) -> list[str]:
    with get_db() as db:
        rows = db.fetchall(
            "SELECT Word FROM MemberDailyWords WHERE UserId = %s AND Day = %s ORDER BY Word",
            (user_id, day),
        )
    return [str(r[0]) for r in rows]


def update_daily_word(user_id: str, day: str, word: str, learned: bool) -> None:
    normalized = unicodedata.normalize("NFC", word.strip())
    now = utc_now()
    with get_db() as db:
        if learned:
            if db.is_mysql:
                db.execute(
                    "INSERT IGNORE INTO MemberDailyWords (UserId, Day, Word, CreatedAt) VALUES (%s, %s, %s, %s)",
                    (user_id, day, normalized, dt_to_db(now, True)),
                ).close()
            else:
                db.execute(
                    "INSERT OR IGNORE INTO MemberDailyWords (UserId, Day, Word, CreatedAt) VALUES (%s, %s, %s, %s)",
                    (user_id, day, normalized, dt_to_db(now, False)),
                ).close()
        else:
            db.execute(
                "DELETE FROM MemberDailyWords WHERE UserId = %s AND Day = %s AND Word = %s",
                (user_id, day, normalized),
            ).close()
