"""HTTP views for all K-Lingo API endpoints and wwwroot static file serving."""
from __future__ import annotations

import json
import mimetypes
import re
import time
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from typing import Any

from django.conf import settings
from django.http import FileResponse, Http404, HttpRequest, HttpResponse, JsonResponse

from klingo.auth_service import (
    authenticate_member,
    clear_member_cookie,
    create_member,
    create_session,
    find_member,
    get_or_create_csrf_token,
    has_control_char,
    normalize_email,
    revoke_session,
    set_csrf_cookie,
    set_member_cookie,
)
from klingo.course_service import (
    find_course,
    find_lesson,
    get_course_item_map,
    has_segment,
    list_practice_history,
    load_courses,
    load_lessons,
    parse_request_id,
    public_course,
    public_lesson,
    save_practice_attempt,
)
from klingo.db import is_mysql_configured, utc_now
from klingo.grading import basic_correction, grade_dictation, normalize_dictation
from klingo.mail_service import is_local_host, is_mail_ready, is_preview_enabled, list_preview_messages
from klingo.push_service import (
    get_device_key,
    get_public_key,
    is_push_configured,
    next_due_utc,
    parse_local_time,
    parse_timezone,
    remove_current_device,
    upsert_reminder,
    valid_push_key,
    valid_push_service,
)
from klingo.recovery_service import (
    GENERIC_RECOVERY_MESSAGE,
    INVALID_TOKEN_ERROR,
    consume_action,
    deliver_action_mail,
)
from klingo.study_service import delete_expression, get_member_state, save_expression, save_quiz_progress
from klingo.tutor_service import check_sentence
from klingo.vocab_service import is_valid_day, read_daily_words, update_daily_word

_HANGUL_RE = re.compile(r"[가-힣]")

mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("audio/wav", ".wav")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("application/javascript", ".js")


def _json_body(request: HttpRequest) -> dict[str, Any] | None:
    if not request.body:
        return {}
    try:
        parsed = json.loads(request.body.decode("utf-8"))
        return parsed if isinstance(parsed, dict) else None
    except (UnicodeDecodeError, ValueError):
        return None


def _require_auth(request: HttpRequest) -> str | None:
    return getattr(request, "klingo_user_id", None)


def _unauthorized() -> JsonResponse:
    return JsonResponse({"error": "로그인 후 이용해 주세요."}, status=401)


def _method_not_allowed(allowed: list[str]) -> HttpResponse:
    resp = HttpResponse(status=405)
    resp["Allow"] = ", ".join(allowed)
    return resp


# ---------------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------------


def health(request: HttpRequest) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    return JsonResponse(
        {
            "status": "ok",
            "framework": "django",
            "database": "mysql" if is_mysql_configured() else "sqlite",
        }
    )


# ---------------------------------------------------------------------------
# Auth & Account Recovery
# ---------------------------------------------------------------------------


def auth_me(request: HttpRequest) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    user_id = _require_auth(request)
    member = find_member(user_id) if user_id else None
    csrf_token, signed_csrf = get_or_create_csrf_token(request)
    resp = JsonResponse(
        {
            "user": member.to_public() if member else None,
            "csrfToken": csrf_token,
            "mailPreview": is_preview_enabled(),
        }
    )
    set_csrf_cookie(resp, request, signed_csrf)
    return resp


def auth_register(request: HttpRequest) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    if _require_auth(request):
        return JsonResponse({"error": "로그아웃 후 새 계정을 만들어 주세요."}, status=409)
    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "올바른 이메일, 2~40자 닉네임, 12~128자 비밀번호를 입력해 주세요."}, status=400)

    email = normalize_email(data.get("email"))
    password = data.get("password")
    raw_name = data.get("displayName")
    name = raw_name.strip() if isinstance(raw_name, str) else ""

    if (
        email is None
        or not isinstance(password, str)
        or len(password) < 12
        or len(password) > 128
        or len(name) < 2
        or len(name) > 40
        or has_control_char(name)
    ):
        return JsonResponse(
            {"error": "올바른 이메일, 2~40자 닉네임, 12~128자 비밀번호를 입력해 주세요."},
            status=400,
        )

    if not is_mail_ready():
        return JsonResponse({"error": "메일 발송 준비 중이에요. 잠시 후 다시 이용해 주세요."}, status=503)

    member = create_member(email, name, password)
    if member is None:
        return JsonResponse({"error": "이미 가입된 이메일이에요. 로그인해 주세요."}, status=409)

    if not deliver_action_mail(email, "verify"):
        return JsonResponse(
            {"error": "계정은 생성되었지만 메일 발송을 준비하지 못했어요. 인증 메일 재전송을 이용해 주세요."},
            status=503,
        )

    return JsonResponse(
        {
            "requiresVerification": True,
            "message": "이메일 인증을 완료한 뒤 로그인해 주세요.",
        }
    )


def auth_login(request: HttpRequest) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "이메일 또는 비밀번호를 확인해 주세요."}, status=401)

    email = normalize_email(data.get("email"))
    password = data.get("password")
    if email is None or not isinstance(password, str) or len(password) > 128:
        return JsonResponse({"error": "이메일 또는 비밀번호를 확인해 주세요."}, status=401)

    member = authenticate_member(email, password)
    if member is None:
        return JsonResponse(
            {"error": "이메일 또는 비밀번호를 확인해 주세요. 반복해서 실패했다면 15분 후 다시 시도해 주세요."},
            status=401,
        )

    if not member.email_confirmed:
        return JsonResponse(
            {
                "error": "이메일 인증 후 로그인해 주세요. 인증 메일을 다시 받을 수 있어요.",
                "code": "email_unverified",
            },
            status=403,
        )

    prev_user_id = _require_auth(request)
    prev_session = getattr(request, "klingo_session_token", None)
    if prev_user_id and prev_session:
        remove_current_device(request, prev_user_id)
        revoke_session(prev_session)

    session_token = create_session(member)
    if session_token is None:
        return JsonResponse({"error": "계정 상태가 변경되었어요. 다시 로그인해 주세요."}, status=401)

    resp = JsonResponse({"user": member.to_public()})
    set_member_cookie(resp, request, member.id, session_token)
    return resp


def auth_logout(request: HttpRequest) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    user_id = _require_auth(request)
    if not user_id:
        return _unauthorized()
    remove_current_device(request, user_id)
    session_token = getattr(request, "klingo_session_token", None)
    if session_token:
        revoke_session(session_token)
    resp = HttpResponse(status=204)
    clear_member_cookie(resp)
    return resp


def _handle_recovery_request(request: HttpRequest, purpose: str) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    if not is_mail_ready():
        return JsonResponse({"error": "메일 발송 준비 중이에요. 잠시 후 다시 이용해 주세요."}, status=503)

    started = time.monotonic()
    data = _json_body(request) or {}
    email = normalize_email(data.get("email"))
    if email is not None:
        deliver_action_mail(email, purpose)

    delay_ms = int(getattr(settings, "KLINGO_RECOVERY_DELAY_MS", 500))
    if delay_ms > 0:
        remaining = (delay_ms / 1000.0) - (time.monotonic() - started)
        if remaining > 0:
            time.sleep(remaining)

    return JsonResponse({"message": GENERIC_RECOVERY_MESSAGE})


def auth_resend_verification(request: HttpRequest) -> HttpResponse:
    return _handle_recovery_request(request, "verify")


def auth_forgot_password(request: HttpRequest) -> HttpResponse:
    return _handle_recovery_request(request, "reset")


def auth_verify_email(request: HttpRequest) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    data = _json_body(request) or {}
    user_id = consume_action(data.get("token"), "verify", None)
    if user_id is None:
        return JsonResponse({"error": INVALID_TOKEN_ERROR}, status=400)
    return JsonResponse({"message": "이메일 인증을 완료했어요. 이제 로그인할 수 있어요."})


def auth_reset_password(request: HttpRequest) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    data = _json_body(request) or {}
    password = data.get("password")
    if not isinstance(password, str) or len(password) < 12 or len(password) > 128:
        return JsonResponse({"error": "비밀번호는 12~128자로 입력해 주세요."}, status=400)

    user_id = consume_action(data.get("token"), "reset", password)
    if user_id is None:
        return JsonResponse({"error": INVALID_TOKEN_ERROR}, status=400)

    current_uid = _require_auth(request)
    current_session = getattr(request, "klingo_session_token", None)
    if current_uid and current_uid != user_id and current_session:
        remove_current_device(request, current_uid)
        revoke_session(current_session)

    resp = JsonResponse(
        {"message": "비밀번호를 변경하고 기존 로그인을 모두 종료했어요. 새 비밀번호로 로그인해 주세요."}
    )
    clear_member_cookie(resp)
    return resp


def dev_mail_preview(request: HttpRequest) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    host = request.get_host().split(":")[0]
    remote_ip = request.META.get("REMOTE_ADDR", "")
    if not is_preview_enabled() or not is_local_host(host) or not is_local_host(remote_ip):
        return HttpResponse(status=404)
    resp = JsonResponse(list_preview_messages(), safe=False)
    resp["Cross-Origin-Resource-Policy"] = "same-origin"
    return resp


# ---------------------------------------------------------------------------
# Course & Practice (Dictation & Writing)
# ---------------------------------------------------------------------------


def course_list(request: HttpRequest) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    return JsonResponse([public_course(c) for c in load_courses()], safe=False)


def course_detail(request: HttpRequest, course_id: str) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    course = find_course(course_id)
    if course is None:
        return HttpResponse(status=404)
    return JsonResponse(public_course(course))


def practice_history(request: HttpRequest) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    user_id = _require_auth(request)
    if not user_id:
        return _unauthorized()
    return JsonResponse(list_practice_history(user_id), safe=False)


def _handle_dictation(request: HttpRequest, persist: bool) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    user_id = _require_auth(request) if persist else None
    if persist and not user_id:
        return _unauthorized()

    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "듣고 쓴 문장을 입력해 주세요."}, status=400)

    req_id = parse_request_id(data.get("requestId"))
    item_id = data.get("itemId")
    text = data.get("text")
    item_map = get_course_item_map()

    if (
        req_id is None
        or not isinstance(item_id, str)
        or item_id not in item_map
        or not isinstance(text, str)
        or not text.strip()
        or len(text) > 360
        or len(normalize_dictation(text)) == 0
    ):
        return JsonResponse({"error": "듣고 쓴 문장을 입력해 주세요."}, status=400)

    course, item = item_map[item_id]
    score, differences = grade_dictation(text, item["answer"])
    feedback = {
        "reference": item["answer"],
        "score": score,
        "differences": differences,
    }
    if not persist:
        return JsonResponse(feedback)

    status_code, payload = save_practice_attempt(
        user_id=user_id,  # type: ignore[arg-type]
        request_id=req_id,
        lesson_id=course["id"],
        task_id=item_id,
        attempt_type="dictation",
        answer=text,
        feedback=feedback,
        score=score,
    )
    return JsonResponse(payload, status=status_code)


def practice_dictation(request: HttpRequest) -> HttpResponse:
    return _handle_dictation(request, persist=True)


def guest_practice_dictation(request: HttpRequest) -> HttpResponse:
    return _handle_dictation(request, persist=False)


def _handle_writing(request: HttpRequest, persist: bool) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    user_id = _require_auth(request) if persist else None
    if persist and not user_id:
        return _unauthorized()

    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "각 칸에 한국어 문장을 입력해 주세요."}, status=400)

    req_id = parse_request_id(data.get("requestId"))
    lesson_id = data.get("lessonId")
    sentences = data.get("sentences")
    language = data.get("language")
    course = find_course(lesson_id) if isinstance(lesson_id, str) else None

    if (
        req_id is None
        or course is None
        or not isinstance(sentences, list)
        or len(sentences) != len(course.get("prompts", []))
        or any(
            not isinstance(s, str) or not s.strip() or len(s) > 360 or not _HANGUL_RE.search(s)
            for s in sentences
        )
    ):
        return JsonResponse({"error": "각 칸에 한국어 문장을 입력해 주세요."}, status=400)

    items: list[dict[str, Any]] = []
    prompts = course.get("prompts", [])
    for idx, raw_sentence in enumerate(sentences):
        original = raw_sentence.strip()
        status_code, ai_result = check_sentence(original, prompts[idx], language)
        if status_code == 200 and ai_result is not None:
            items.append(
                {
                    "original": original,
                    "suggested": ai_result["corrected"],
                    "reasons": ai_result["reasons"],
                    "mode": "AI 교정 제안",
                }
            )
        else:
            items.append(basic_correction(original))

    feedback = {"items": items}
    if not persist:
        return JsonResponse(feedback)

    status_code, payload = save_practice_attempt(
        user_id=user_id,  # type: ignore[arg-type]
        request_id=req_id,
        lesson_id=course["id"],
        task_id="writing",
        attempt_type="writing",
        answer=sentences,
        feedback=feedback,
        score=None,
    )
    return JsonResponse(payload, status=status_code)


def practice_writing(request: HttpRequest) -> HttpResponse:
    return _handle_writing(request, persist=True)


def guest_practice_writing(request: HttpRequest) -> HttpResponse:
    return _handle_writing(request, persist=False)


# ---------------------------------------------------------------------------
# Video Lessons, Saved Expressions, Quiz
# ---------------------------------------------------------------------------


def lessons_list(request: HttpRequest) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    return JsonResponse([public_lesson(lesson) for lesson in load_lessons()], safe=False)


def study_state(request: HttpRequest) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    user_id = _require_auth(request)
    if not user_id:
        return _unauthorized()
    return JsonResponse(get_member_state(user_id))


def saved_expression(request: HttpRequest, segment_id: int) -> HttpResponse:
    if request.method not in ("POST", "DELETE"):
        return _method_not_allowed(["POST", "DELETE"])
    user_id = _require_auth(request)
    if not user_id:
        return _unauthorized()

    if request.method == "POST":
        if not has_segment(segment_id):
            return HttpResponse(status=404)
        save_expression(user_id, segment_id)
        return HttpResponse(status=200)

    delete_expression(user_id, segment_id)
    return HttpResponse(status=200)


def _handle_quiz(request: HttpRequest, lesson_id: int, persist: bool) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    user_id = _require_auth(request) if persist else None
    if persist and not user_id:
        return _unauthorized()

    lesson = find_lesson(lesson_id)
    if lesson is None:
        return HttpResponse(status=404)

    data = _json_body(request)
    answers = data.get("answers") if isinstance(data, dict) else None
    questions = lesson.get("questions", [])
    if (
        not isinstance(answers, list)
        or len(answers) != len(questions)
        or any(
            not isinstance(a, int) or isinstance(a, bool) or a < 0 or a >= len(questions[i]["choices"])
            for i, a in enumerate(answers)
        )
    ):
        return JsonResponse({"error": "모든 문제의 보기를 선택하세요."}, status=400)

    results = [
        {
            "correct": q["answer"] == answers[i],
            "answer": q["answer"],
            "explanation": q["explanation"],
        }
        for i, q in enumerate(questions)
    ]
    correct_count = sum(1 for r in results if r["correct"])
    score = int(
        (Decimal(correct_count) * Decimal(100) / Decimal(max(1, len(results)))).quantize(
            Decimal("1"), rounding=ROUND_HALF_UP
        )
    )
    if persist:
        save_quiz_progress(user_id, lesson_id, score)  # type: ignore[arg-type]
    return JsonResponse({"score": score, "results": results})


def quiz_submit(request: HttpRequest, lesson_id: int) -> HttpResponse:
    return _handle_quiz(request, lesson_id, persist=True)


def guest_quiz_submit(request: HttpRequest, lesson_id: int) -> HttpResponse:
    return _handle_quiz(request, lesson_id, persist=False)


# ---------------------------------------------------------------------------
# Sentence Tutor
# ---------------------------------------------------------------------------


def _handle_correction(request: HttpRequest, require_member: bool) -> HttpResponse:
    if request.method != "POST":
        return _method_not_allowed(["POST"])
    if require_member and not _require_auth(request):
        return _unauthorized()

    data = _json_body(request)
    if data is None:
        return HttpResponse(status=400)
    status_code, payload = check_sentence(data.get("text"), data.get("question"), data.get("language"))
    if payload is None:
        return HttpResponse(status=status_code)
    return JsonResponse(payload, status=status_code)


def sentence_correction(request: HttpRequest) -> HttpResponse:
    return _handle_correction(request, require_member=True)


def guest_sentence_correction(request: HttpRequest) -> HttpResponse:
    return _handle_correction(request, require_member=False)


# ---------------------------------------------------------------------------
# Member Daily Vocabulary
# ---------------------------------------------------------------------------


def daily_progress(request: HttpRequest) -> HttpResponse:
    if request.method not in ("GET", "POST"):
        return _method_not_allowed(["GET", "POST"])
    user_id = _require_auth(request)
    if not user_id:
        return _unauthorized()

    if request.method == "GET":
        day = request.GET.get("day")
        if not is_valid_day(day):
            return JsonResponse({"error": "올바른 날짜를 선택해 주세요."}, status=400)
        return JsonResponse({"day": day, "words": read_daily_words(user_id, day)})  # type: ignore[arg-type]

    data = _json_body(request) or {}
    day = data.get("day")
    word = data.get("word")
    learned = data.get("learned")
    if (
        not is_valid_day(day)
        or not isinstance(word, str)
        or not word.strip()
        or len(word) > 80
        or has_control_char(word)
        or not isinstance(learned, bool)
    ):
        return JsonResponse({"error": "단어와 학습 날짜를 확인해 주세요."}, status=400)

    update_daily_word(user_id, day, word, learned)  # type: ignore[arg-type]
    return HttpResponse(status=204)


# ---------------------------------------------------------------------------
# Daily Push Reminder
# ---------------------------------------------------------------------------


def reminder_key(request: HttpRequest) -> HttpResponse:
    if request.method != "GET":
        return _method_not_allowed(["GET"])
    return JsonResponse({"publicKey": get_public_key()})


def reminder_manage(request: HttpRequest) -> HttpResponse:
    if request.method not in ("POST", "DELETE"):
        return _method_not_allowed(["POST", "DELETE"])
    user_id = _require_auth(request)
    if not user_id:
        return _unauthorized()

    if request.method == "DELETE":
        remove_current_device(request, user_id)
        return HttpResponse(status=204)

    if not is_push_configured():
        return HttpResponse(status=503)

    data = _json_body(request) or {}
    local_time = parse_local_time(data.get("time"))
    zone = parse_timezone(data.get("zone"))
    endpoint = data.get("endpoint")
    p256dh = data.get("p256dh")
    auth_key = data.get("auth")

    if (
        local_time is None
        or zone is None
        or not valid_push_service(endpoint)
        or not valid_push_key(p256dh, 65)
        or not valid_push_key(auth_key, 16)
    ):
        return HttpResponse(status=400)

    resp = HttpResponse(status=204)
    device_id = get_device_key(request, resp, create=True)
    due = next_due_utc(utc_now(), local_time, zone)
    upsert_reminder(
        device_id=device_id,  # type: ignore[arg-type]
        user_id=user_id,
        endpoint=endpoint,  # type: ignore[arg-type]
        p256dh=p256dh,  # type: ignore[arg-type]
        auth_key=auth_key,  # type: ignore[arg-type]
        local_time_str=data["time"],
        zone_name=data["zone"],
        due_utc=due,
    )
    return resp


# ---------------------------------------------------------------------------
# Static Frontend Assets (wwwroot/)
# ---------------------------------------------------------------------------


def _serve_file(path: Path) -> HttpResponse:
    wwwroot = Path(settings.WWWROOT_DIR).resolve()
    try:
        resolved = path.resolve()
        resolved.relative_to(wwwroot)
    except ValueError as exc:
        raise Http404 from exc
    if not resolved.is_file():
        raise Http404
    content_type, _ = mimetypes.guess_type(str(resolved))
    return FileResponse(resolved.open("rb"), content_type=content_type or "application/octet-stream")


def serve_index(request: HttpRequest) -> HttpResponse:
    if request.method not in ("GET", "HEAD"):
        return _method_not_allowed(["GET", "HEAD"])
    return _serve_file(Path(settings.WWWROOT_DIR) / "index.html")


def serve_wwwroot(request: HttpRequest, asset_path: str) -> HttpResponse:
    if request.method not in ("GET", "HEAD"):
        return _method_not_allowed(["GET", "HEAD"])
    if asset_path.startswith("api/"):
        return JsonResponse({"error": "요청한 경로를 찾을 수 없어요."}, status=404)
    candidate = Path(settings.WWWROOT_DIR) / asset_path
    if candidate.is_dir():
        candidate = candidate / "index.html"
    return _serve_file(candidate)
