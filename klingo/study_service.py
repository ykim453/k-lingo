"""Member saved expressions and video lesson quiz progress."""
from __future__ import annotations

from typing import Any

from klingo.db import db_to_dt, dt_to_db, dt_to_iso, get_db, utc_now


def get_member_state(user_id: str) -> dict[str, Any]:
    with get_db() as db:
        saved_rows = db.fetchall(
            "SELECT SegmentId FROM MemberSavedExpressions WHERE UserId = %s",
            (user_id,),
        )
        progress_rows = db.fetchall(
            "SELECT ContentId, LastScore, CompletedAt FROM MemberLearningProgress WHERE UserId = %s",
            (user_id,),
        )
    saved = [int(r[0]) for r in saved_rows]
    progress = [
        {
            "contentId": int(r[0]),
            "score": int(r[1]),
            "completedAt": dt_to_iso(db_to_dt(r[2]) or utc_now()),
        }
        for r in progress_rows
    ]
    return {"saved": saved, "progress": progress}


def save_expression(user_id: str, segment_id: int) -> None:
    now = utc_now()
    with get_db() as db:
        if db.is_mysql:
            db.execute(
                "INSERT IGNORE INTO MemberSavedExpressions (UserId, SegmentId, CreatedAt) VALUES (%s, %s, %s)",
                (user_id, segment_id, dt_to_db(now, True)),
            ).close()
        else:
            db.execute(
                "INSERT OR IGNORE INTO MemberSavedExpressions (UserId, SegmentId, CreatedAt) VALUES (%s, %s, %s)",
                (user_id, segment_id, dt_to_db(now, False)),
            ).close()


def delete_expression(user_id: str, segment_id: int) -> None:
    with get_db() as db:
        db.execute(
            "DELETE FROM MemberSavedExpressions WHERE UserId = %s AND SegmentId = %s",
            (user_id, segment_id),
        ).close()


def save_quiz_progress(user_id: str, content_id: int, score: int) -> None:
    now = utc_now()
    with get_db() as db:
        if db.is_mysql:
            db.execute(
                "INSERT INTO MemberLearningProgress (UserId, ContentId, LastScore, CompletedAt) "
                "VALUES (%s, %s, %s, %s) "
                "ON DUPLICATE KEY UPDATE LastScore = VALUES(LastScore), CompletedAt = VALUES(CompletedAt)",
                (user_id, content_id, score, dt_to_db(now, True)),
            ).close()
        else:
            db.execute(
                "INSERT INTO MemberLearningProgress (UserId, ContentId, LastScore, CompletedAt) "
                "VALUES (%s, %s, %s, %s) "
                "ON CONFLICT(UserId, ContentId) DO UPDATE SET LastScore = excluded.LastScore, CompletedAt = excluded.CompletedAt",
                (user_id, content_id, score, dt_to_db(now, False)),
            ).close()
