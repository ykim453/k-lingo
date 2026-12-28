"""Course/lesson content loader and member practice attempt store (idempotency & history)."""
from __future__ import annotations

import json
import uuid
from functools import lru_cache
from pathlib import Path
from typing import Any

from django.conf import settings

from klingo.db import db_to_dt, dt_to_db, dt_to_iso, get_db, utc_now


@lru_cache(maxsize=1)
def load_courses() -> list[dict[str, Any]]:
    path = Path(settings.DATA_DIR) / "course.json"
    return json.loads(path.read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def load_lessons() -> list[dict[str, Any]]:
    path = Path(settings.DATA_DIR) / "lessons.json"
    return json.loads(path.read_text(encoding="utf-8"))


def get_course_item_map() -> dict[str, tuple[dict[str, Any], dict[str, Any]]]:
    mapping: dict[str, tuple[dict[str, Any], dict[str, Any]]] = {}
    for course in load_courses():
        for item in course.get("items", []):
            mapping[item["id"]] = (course, item)
    return mapping


def find_course(course_id: str) -> dict[str, Any] | None:
    for c in load_courses():
        if c.get("id") == course_id:
            return c
    return None


def find_lesson(lesson_id: int) -> dict[str, Any] | None:
    for lesson in load_lessons():
        if int(lesson.get("id", -1)) == lesson_id:
            return lesson
    return None


def has_segment(segment_id: int) -> bool:
    for lesson in load_lessons():
        for seg in lesson.get("segments", []):
            if int(seg.get("id", -1)) == segment_id:
                return True
    return False


def public_course(c: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": c["id"],
        "level": c["level"],
        "title": c["title"],
        "objective": c["objective"],
        "topics": c.get("topics", []),
        "prompts": c.get("prompts", []),
        "examples": c.get("examples", []),
        "titleEnglish": c.get("titleEnglish"),
        "objectiveEnglish": c.get("objectiveEnglish"),
        "notes": c.get("notes") or [],
        "sentenceCount": len(c.get("prompts", [])),
        "items": [{"id": i["id"], "audio": f"study/audio/{i['id']}.wav"} for i in c.get("items", [])],
    }


def public_lesson(lesson: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": lesson["id"],
        "title": lesson["title"],
        "topic": lesson["topic"],
        "icon": lesson["icon"],
        "description": lesson["description"],
        "segments": lesson.get("segments", []),
        "questions": [
            {"id": q["id"], "text": q["text"], "choices": q["choices"]}
            for q in lesson.get("questions", [])
        ],
    }


def parse_request_id(value: Any) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return None
    try:
        parsed = uuid.UUID(value.strip())
    except ValueError:
        return None
    if parsed.int == 0:
        return None
    return str(parsed)


def save_practice_attempt(
    user_id: str,
    request_id: str,
    lesson_id: str,
    task_id: str,
    attempt_type: str,
    answer: Any,
    feedback: dict[str, Any],
    score: int | None,
) -> tuple[int, dict[str, Any]]:
    """Persist practice attempt with (UserId, RequestId) idempotency and 409 conflict detection."""
    now = utc_now()
    answer_json = json.dumps(answer, ensure_ascii=False, separators=(",", ":"))
    feedback_json = json.dumps(feedback, ensure_ascii=False, separators=(",", ":"))

    with get_db() as db:
        if db.is_mysql:
            db.execute(
                "INSERT INTO MemberPracticeAttempt "
                "(UserId, RequestId, LessonId, TaskId, Type, AnswerJson, FeedbackJson, Score, CreatedAt) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s) "
                "ON DUPLICATE KEY UPDATE Id = Id",
                (
                    user_id,
                    request_id,
                    lesson_id,
                    task_id,
                    attempt_type,
                    answer_json,
                    feedback_json,
                    score,
                    dt_to_db(now, True),
                ),
            ).close()
        else:
            db.execute(
                "INSERT OR IGNORE INTO MemberPracticeAttempt "
                "(UserId, RequestId, LessonId, TaskId, Type, AnswerJson, FeedbackJson, Score, CreatedAt) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
                (
                    user_id,
                    request_id,
                    lesson_id,
                    task_id,
                    attempt_type,
                    answer_json,
                    feedback_json,
                    score,
                    dt_to_db(now, False),
                ),
            ).close()

        row = db.fetchone(
            "SELECT RequestId, LessonId, TaskId, Type, AnswerJson, FeedbackJson, Score, CreatedAt "
            "FROM MemberPracticeAttempt WHERE UserId = %s AND RequestId = %s",
            (user_id, request_id),
        )
        assert row is not None
        saved_lesson = str(row[1])
        saved_task = str(row[2])
        saved_type = str(row[3])
        saved_answer = json.loads(row[4]) if isinstance(row[4], str) else row[4]
        saved_feedback = json.loads(row[5]) if isinstance(row[5], str) else row[5]
        saved_score = None if row[6] is None else int(row[6])

        first_score = None
        if attempt_type == "dictation":
            first_row = db.fetchone(
                "SELECT Score FROM MemberPracticeAttempt "
                "WHERE UserId = %s AND LessonId = %s AND TaskId = %s AND Type = 'dictation' "
                "ORDER BY Id LIMIT 1",
                (user_id, lesson_id, task_id),
            )
            if first_row and first_row[0] is not None:
                first_score = int(first_row[0])

    if (
        saved_lesson != lesson_id
        or saved_task != task_id
        or saved_type != attempt_type
        or saved_answer != answer
    ):
        return 409, {"error": "이 제출 번호는 다른 답변에 사용되었습니다."}

    if saved_type == "dictation":
        return 200, {
            "score": saved_score,
            "firstScore": first_score,
            "reference": saved_feedback.get("reference"),
            "differences": saved_feedback.get("differences", []),
        }
    return 200, saved_feedback


def list_practice_history(user_id: str) -> list[dict[str, Any]]:
    with get_db() as db:
        rows = db.fetchall(
            "SELECT RequestId, LessonId, TaskId, Type, AnswerJson, FeedbackJson, Score, CreatedAt "
            "FROM MemberPracticeAttempt WHERE UserId = %s ORDER BY Id DESC LIMIT 20",
            (user_id,),
        )
    result: list[dict[str, Any]] = []
    for r in rows:
        created = db_to_dt(r[7]) or utc_now()
        result.append(
            {
                "requestId": str(r[0]),
                "lessonId": str(r[1]),
                "taskId": str(r[2]),
                "type": str(r[3]),
                "answer": json.loads(r[4]) if isinstance(r[4], str) else r[4],
                "feedback": json.loads(r[5]) if isinstance(r[5], str) else r[5],
                "score": None if r[6] is None else int(r[6]),
                "createdAt": dt_to_iso(created),
            }
        )
    return result
