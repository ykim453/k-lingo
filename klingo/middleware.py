"""Security headers, HTTPS/Origin/CSRF guards, rate limiting, and DB error middleware."""
from __future__ import annotations

import logging
import threading
import time
from urllib.parse import urlparse

from django.conf import settings
from django.http import HttpRequest, HttpResponse, JsonResponse

from klingo.auth_service import (
    clear_member_cookie,
    is_valid_session,
    read_member_cookie,
    validate_csrf,
)
from klingo.db import DatabaseUnavailableError
from klingo.mail_service import is_local_host

logger = logging.getLogger("klingo.middleware")

_MUTATING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}

_RATE_LIMIT_RULES: list[tuple[str, str, int]] = [
    ("/api/auth/register", "accounts", 20),
    ("/api/auth/login", "accounts", 20),
    ("/api/auth/resend-verification", "recovery", 20),
    ("/api/auth/forgot-password", "recovery", 20),
    ("/api/auth/verify-email", "recovery", 20),
    ("/api/auth/reset-password", "recovery", 20),
    ("/api/guest/", "guest-learning", 60),
]


class FixedWindowRateLimiter:
    """Thread-safe in-memory per-IP fixed-window rate limiter (60s window)."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._buckets: dict[tuple[str, str], tuple[int, int]] = {}

    def allow(self, policy: str, client_ip: str, limit: int, window_seconds: int = 60) -> bool:
        window_id = int(time.monotonic() // window_seconds)
        key = (policy, client_ip)
        with self._lock:
            current = self._buckets.get(key)
            if current is None or current[0] != window_id:
                self._buckets[key] = (window_id, 1)
                if len(self._buckets) > 10000:
                    self._buckets = {k: v for k, v in self._buckets.items() if v[0] == window_id}
                return True
            if current[1] >= limit:
                return False
            self._buckets[key] = (window_id, current[1] + 1)
            return True

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = FixedWindowRateLimiter()


def _client_ip(request: HttpRequest) -> str:
    return request.META.get("REMOTE_ADDR", "unknown") or "unknown"


def _match_rate_limit(path: str) -> tuple[str, int] | None:
    for prefix, policy, limit in _RATE_LIMIT_RULES:
        if prefix.endswith("/"):
            if path.startswith(prefix):
                return policy, limit
        elif path == prefix:
            return policy, limit
    return None


class KLingoSecurityMiddleware:
    """Replicates ASP.NET Core AccountAuth.Guard, cookie validation, rate limits, and DB 503."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        request.klingo_user_id = None  # type: ignore[attr-defined]
        request.klingo_session_token = None  # type: ignore[attr-defined]
        stale_cookie = False

        if not request.path.startswith("/api"):
            response = self.get_response(request)
            response.setdefault("X-Content-Type-Options", "nosniff")
            return response

        # 1. Body size limit (64 KB)
        max_bytes = getattr(settings, "KLINGO_MAX_BODY_BYTES", 64 * 1024)
        content_length = request.META.get("CONTENT_LENGTH")
        if content_length:
            try:
                if int(content_length) > max_bytes:
                    return self._api_json({"error": "요청 본문이 너무 큽니다."}, status=413)
            except ValueError:
                pass
        if len(request.body) > max_bytes:
            return self._api_json({"error": "요청 본문이 너무 큽니다."}, status=413)

        # 2. HTTPS enforcement outside local loopback
        host = request.get_host().split(":")[0]
        remote_ip = _client_ip(request)
        if not request.is_secure() and not (is_local_host(host) and is_local_host(remote_ip)):
            return self._api_json({"error": "회원 기능은 HTTPS 연결에서 이용해 주세요."}, status=400)

        # 3. Mutating request Origin + X-KLingo + CSRF checks
        if request.method in _MUTATING_METHODS:
            has_custom = "HTTP_X_KLINGO" in request.META
            origin = request.META.get("HTTP_ORIGIN", "")
            origin_ok = True
            if origin:
                parsed = urlparse(origin)
                expected_host = request.get_host().lower()
                origin_ok = (
                    parsed.scheme == request.scheme
                    and parsed.netloc.lower() == expected_host
                )
            if not has_custom or not origin_ok:
                return self._api_json({"error": "요청 출처를 확인할 수 없어요."}, status=403)
            if not validate_csrf(request):
                return self._api_json(
                    {"error": "화면을 새로 고친 뒤 다시 시도해 주세요.", "code": "csrf"},
                    status=403,
                )

        # 4. Rate limiting
        if getattr(settings, "KLINGO_RATE_LIMIT_ENABLED", True):
            rule = _match_rate_limit(request.path)
            if rule is not None:
                policy, limit = rule
                if not rate_limiter.allow(policy, remote_ip, limit):
                    resp = self._api_json(
                        {"error": "시도가 너무 많아요. 잠시 후 다시 시도해 주세요."},
                        status=429,
                    )
                    resp["Retry-After"] = "60"
                    return resp

        # 5. Validate member session cookie
        try:
            cookie_pair = read_member_cookie(request)
            if cookie_pair is not None:
                user_id, session_token = cookie_pair
                if is_valid_session(user_id, session_token):
                    request.klingo_user_id = user_id  # type: ignore[attr-defined]
                    request.klingo_session_token = session_token  # type: ignore[attr-defined]
                else:
                    stale_cookie = True

            response = self.get_response(request)
        except DatabaseUnavailableError:
            logger.exception("Database operation failed")
            response = self._api_json(
                {"error": "MySQL 연결과 database.sql 실행 여부를 확인하세요."},
                status=503,
            )

        if stale_cookie:
            clear_member_cookie(response)

        self._apply_api_headers(response)
        return response

    @staticmethod
    def _apply_api_headers(response: HttpResponse) -> None:
        response["Cache-Control"] = "no-cache, no-store"
        response["Pragma"] = "no-cache"
        response.setdefault("X-Content-Type-Options", "nosniff")
        response.setdefault("X-Frame-Options", "DENY")
        response.setdefault("Referrer-Policy", "same-origin")

    @classmethod
    def _api_json(cls, data: dict, status: int) -> JsonResponse:
        resp = JsonResponse(data, status=status)
        cls._apply_api_headers(resp)
        return resp
