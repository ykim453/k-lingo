"""Comprehensive Django test suite for K-Lingo backend."""
from __future__ import annotations

import base64
import json
import os
import re
import tempfile
import unicodedata
import uuid
from pathlib import Path
from unittest.mock import patch

from django.test import Client, SimpleTestCase, override_settings

from klingo.db import reset_sqlite_cache
from klingo.grading import basic_correction, grade_dictation
from klingo.middleware import rate_limiter
from klingo.push_service import generate_vapid_keys


class GradingUnitTests(SimpleTestCase):
    def test_exact_match_ignores_trailing_punctuation(self):
        score, diffs = grade_dictation("학교에 가요", "학교에 가요.")
        self.assertEqual(score, 100)
        self.assertEqual(diffs, [])

    def test_single_char_substitution_score_83(self):
        score, diffs = grade_dictation("학교에 가오", "학교에 가요.")
        self.assertEqual(score, 83)
        self.assertEqual(
            diffs,
            [{"kind": "교체", "entered": "오", "expected": "요"}],
        )

    def test_nfd_hangul_normalized_to_nfc(self):
        nfd = unicodedata.normalize("NFD", "학교에 가요")
        score, diffs = grade_dictation(nfd, "학교에 가요.")
        self.assertEqual(score, 100)
        self.assertEqual(diffs, [])

    def test_addition_and_deletion_diffs(self):
        score, diffs = grade_dictation("학교 가요", "학교에 가요")
        self.assertLess(score, 100)
        self.assertIn({"kind": "추가", "entered": "", "expected": "에"}, diffs)

        score2, diffs2 = grade_dictation("학교에에 가요", "학교에 가요")
        self.assertLess(score2, 100)
        self.assertIn({"kind": "덜어 쓰기", "entered": "에", "expected": ""}, diffs2)

    def test_basic_correction_rules(self):
        res = basic_correction("객실를 예약하고싶어요.")
        self.assertEqual(res["suggested"], "객실을 예약하고 싶어요.")
        self.assertEqual(res["mode"], "기본 교정")
        self.assertGreaterEqual(len(res["reasons"]), 2)


class KLingoApiTests(SimpleTestCase):
    def setUp(self):
        self._tmpdir = tempfile.TemporaryDirectory()
        self._app_data = Path(self._tmpdir.name) / "App_Data"
        self._app_data.mkdir(parents=True, exist_ok=True)
        self._sqlite_file = str(self._app_data / "test_klingo.sqlite3")
        reset_sqlite_cache()
        rate_limiter.reset()

        self._override = override_settings(
            DEBUG=True,
            DATABASES={
                "default": {
                    "ENGINE": "django.db.backends.sqlite3",
                    "NAME": self._sqlite_file,
                }
            },
            APP_DATA_DIR=self._app_data,
            KLINGO_MYSQL_CONNECTION="",
            KLINGO_MYSQL_HOST="",
            KLINGO_MAIL_MODE="Pickup",
            KLINGO_MAIL_PUBLIC_BASE_URL="http://127.0.0.1:8000",
            KLINGO_RECOVERY_DELAY_MS=0,
            KLINGO_RATE_LIMIT_ENABLED=True,
            KLINGO_TUTOR_MODEL="",
        )
        self._override.enable()
        self.client = Client()

    def tearDown(self):
        self._override.disable()
        reset_sqlite_cache()
        self._tmpdir.cleanup()

    def _get_csrf(self, client: Client | None = None) -> str:
        c = client or self.client
        resp = c.get("/api/auth/me")
        self.assertEqual(resp.status_code, 200)
        return resp.json()["csrfToken"]

    def _api_post(self, path: str, body: dict, csrf: str, client: Client | None = None, **extra):
        c = client or self.client
        headers = {
            "HTTP_X_KLINGO": "1",
            "HTTP_X_CSRF_TOKEN": csrf,
        }
        headers.update(extra)
        return c.post(path, data=json.dumps(body), content_type="application/json", **headers)

    def _api_delete(self, path: str, csrf: str, client: Client | None = None, **extra):
        c = client or self.client
        headers = {
            "HTTP_X_KLINGO": "1",
            "HTTP_X_CSRF_TOKEN": csrf,
        }
        headers.update(extra)
        return c.delete(path, **headers)

    def _register_and_login(
        self,
        email: str = "learner@example.com",
        password: str = "StrongPass1234!",
        name: str = "한국어학습자",
        client: Client | None = None,
    ) -> str:
        c = client or self.client
        csrf = self._get_csrf(c)
        reg = self._api_post(
            "/api/auth/register",
            {"email": email, "password": password, "displayName": name},
            csrf,
            client=c,
        )
        self.assertEqual(reg.status_code, 200)
        self.assertTrue(reg.json()["requiresVerification"])

        # Login before verification must fail with 403 email_unverified
        unverified = self._api_post(
            "/api/auth/login",
            {"email": email, "password": password},
            csrf,
            client=c,
        )
        self.assertEqual(unverified.status_code, 403)
        self.assertEqual(unverified.json().get("code"), "email_unverified")

        # Read verification token from dev mail preview
        mail_resp = c.get("/api/dev/mail")
        self.assertEqual(mail_resp.status_code, 200)
        messages = mail_resp.json()
        matching = [m for m in messages if m["to"] == email]
        self.assertTrue(matching)
        m = re.search(r"token=([0-9a-fA-F]{64})", matching[0]["actionUrl"])
        self.assertIsNotNone(m)
        token = m.group(1)

        verify_resp = self._api_post("/api/auth/verify-email", {"token": token}, csrf, client=c)
        self.assertEqual(verify_resp.status_code, 200)

        login_resp = self._api_post(
            "/api/auth/login",
            {"email": email, "password": password},
            csrf,
            client=c,
        )
        self.assertEqual(login_resp.status_code, 200)
        self.assertEqual(login_resp.json()["user"]["email"], email)
        return csrf

    def test_health_and_static_serving(self):
        h = self.client.get("/api/health")
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.json()["status"], "ok")
        self.assertEqual(h.json()["database"], "sqlite")
        self.assertEqual(h["Cache-Control"], "no-cache, no-store")

        idx = self.client.get("/")
        self.assertEqual(idx.status_code, 200)
        self.assertIn("text/html", idx["Content-Type"])
        idx.close()

        js = self.client.get("/app.js")
        self.assertEqual(js.status_code, 200)
        js.close()

    def test_courses_and_lessons_hide_answers(self):
        courses = self.client.get("/api/course")
        self.assertEqual(courses.status_code, 200)
        data = courses.json()
        self.assertEqual(len(data), 12)
        for c in data:
            for item in c["items"]:
                self.assertNotIn("answer", item)
                self.assertTrue(item["audio"].endswith(".wav"))

        one = self.client.get(f"/api/course/{data[0]['id']}")
        self.assertEqual(one.status_code, 200)
        self.assertEqual(one.json()["id"], data[0]["id"])

        missing = self.client.get("/api/course/does-not-exist")
        self.assertEqual(missing.status_code, 404)

        lessons = self.client.get("/api/lessons")
        self.assertEqual(lessons.status_code, 200)
        ldata = lessons.json()
        self.assertEqual(len(ldata), 3)
        for lesson in ldata:
            for q in lesson["questions"]:
                self.assertNotIn("answer", q)
                self.assertNotIn("explanation", q)

    def test_security_guards_origin_header_and_csrf(self):
        csrf = self._get_csrf()

        # Missing X-KLingo header -> 403
        r1 = self.client.post(
            "/api/guest/practice/dictation",
            data=json.dumps({"requestId": str(uuid.uuid4()), "itemId": "cafe-1", "text": "물 주세요"}),
            content_type="application/json",
            HTTP_X_CSRF_TOKEN=csrf,
        )
        self.assertEqual(r1.status_code, 403)

        # Mismatched Origin -> 403
        r2 = self._api_post(
            "/api/guest/practice/dictation",
            {"requestId": str(uuid.uuid4()), "itemId": "cafe-1", "text": "물 주세요"},
            csrf,
            HTTP_ORIGIN="https://evil.example.com",
        )
        self.assertEqual(r2.status_code, 403)

        # Bad CSRF token -> 403 with code=csrf
        r3 = self._api_post(
            "/api/guest/practice/dictation",
            {"requestId": str(uuid.uuid4()), "itemId": "cafe-1", "text": "물 주세요"},
            "0" * 64,
        )
        self.assertEqual(r3.status_code, 403)
        self.assertEqual(r3.json().get("code"), "csrf")

    def test_auth_session_logout_and_password_reset(self):
        csrf = self._register_and_login()
        me = self.client.get("/api/auth/me")
        self.assertEqual(me.json()["user"]["email"], "learner@example.com")

        # Request password reset
        forgot = self._api_post("/api/auth/forgot-password", {"email": "learner@example.com"}, csrf)
        self.assertEqual(forgot.status_code, 200)

        mails = self.client.get("/api/dev/mail").json()
        reset_mail = next(m for m in mails if "reset-password" in m["actionUrl"])
        token = re.search(r"token=([0-9a-fA-F]{64})", reset_mail["actionUrl"]).group(1)

        reset_resp = self._api_post(
            "/api/auth/reset-password",
            {"token": token, "password": "NewStrongPassword5678!"},
            csrf,
        )
        self.assertEqual(reset_resp.status_code, 200)

        # Existing session must be revoked
        me_after = self.client.get("/api/auth/me")
        self.assertIsNone(me_after.json()["user"])

        # Login with new password succeeds
        login_new = self._api_post(
            "/api/auth/login",
            {"email": "learner@example.com", "password": "NewStrongPassword5678!"},
            csrf,
        )
        self.assertEqual(login_new.status_code, 200)

        # Logout revokes session
        logout = self._api_post("/api/auth/logout", {}, csrf)
        self.assertEqual(logout.status_code, 204)
        self.assertIsNone(self.client.get("/api/auth/me").json()["user"])

    def test_dictation_idempotency_conflict_409_and_first_score(self):
        csrf = self._register_and_login()
        courses = self.client.get("/api/course").json()
        first_item_id = courses[0]["items"][0]["id"]

        # First attempt (imperfect)
        req1 = str(uuid.uuid4())
        r1 = self._api_post(
            "/api/practice/dictation",
            {"requestId": req1, "itemId": first_item_id, "text": "아무 문장"},
            csrf,
        )
        self.assertEqual(r1.status_code, 200)
        body1 = r1.json()
        self.assertEqual(body1["firstScore"], body1["score"])
        reference = body1["reference"]

        # Exact replay of req1 -> idempotent 200
        replay = self._api_post(
            "/api/practice/dictation",
            {"requestId": req1, "itemId": first_item_id, "text": "아무 문장"},
            csrf,
        )
        self.assertEqual(replay.status_code, 200)
        self.assertEqual(replay.json()["score"], body1["score"])

        # Same req1 with DIFFERENT answer -> HTTP 409 Conflict
        conflict = self._api_post(
            "/api/practice/dictation",
            {"requestId": req1, "itemId": first_item_id, "text": reference},
            csrf,
        )
        self.assertEqual(conflict.status_code, 409)

        # New req2 with exact reference -> score 100, firstScore preserved from req1
        req2 = str(uuid.uuid4())
        r2 = self._api_post(
            "/api/practice/dictation",
            {"requestId": req2, "itemId": first_item_id, "text": reference},
            csrf,
        )
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r2.json()["score"], 100)
        self.assertEqual(r2.json()["firstScore"], body1["score"])

        # History contains both attempts
        hist = self.client.get("/api/practice/history")
        self.assertEqual(hist.status_code, 200)
        self.assertEqual(len(hist.json()), 2)

    def test_writing_practice_and_ollama_fallback(self):
        csrf = self._get_csrf()
        course = self.client.get("/api/course").json()[0]
        sentences = ["객실를 예약하고싶어요." for _ in course["prompts"]]
        resp = self._api_post(
            "/api/guest/practice/writing",
            {"requestId": str(uuid.uuid4()), "lessonId": course["id"], "sentences": sentences},
            csrf,
        )
        self.assertEqual(resp.status_code, 200)
        items = resp.json()["items"]
        self.assertEqual(len(items), len(course["prompts"]))
        self.assertEqual(items[0]["mode"], "기본 교정")
        self.assertEqual(items[0]["suggested"], "객실을 예약하고 싶어요.")

        # Guest correction returns 204 when KLINGO_TUTOR_MODEL is unset
        corr = self._api_post("/api/guest/correction", {"text": "학교에 가요."}, csrf)
        self.assertEqual(corr.status_code, 204)

    def test_saved_expressions_quiz_and_vocab_crud(self):
        csrf = self._register_and_login()
        lessons = self.client.get("/api/lessons").json()
        lesson = lessons[0]
        seg_id = lesson["segments"][0]["id"]

        # Save expression
        s1 = self._api_post(f"/api/saved/{seg_id}", {}, csrf)
        self.assertEqual(s1.status_code, 200)

        # Submit quiz
        answers = [0 for _ in lesson["questions"]]
        q = self._api_post(f"/api/quiz/{lesson['id']}", {"answers": answers}, csrf)
        self.assertEqual(q.status_code, 200)
        self.assertIn("score", q.json())

        # Check state
        st = self.client.get("/api/state").json()
        self.assertIn(seg_id, st["saved"])
        self.assertEqual(len(st["progress"]), 1)

        # Delete saved expression
        d1 = self._api_delete(f"/api/saved/{seg_id}", csrf)
        self.assertEqual(d1.status_code, 200)
        self.assertNotIn(seg_id, self.client.get("/api/state").json()["saved"])

        # Daily vocabulary CRUD
        day = "2026-12-28"
        v_add = self._api_post("/api/daily/progress", {"day": day, "word": "예약", "learned": True}, csrf)
        self.assertEqual(v_add.status_code, 204)
        v_get = self.client.get(f"/api/daily/progress?day={day}")
        self.assertEqual(v_get.status_code, 200)
        self.assertEqual(v_get.json()["words"], ["예약"])

        v_del = self._api_post("/api/daily/progress", {"day": day, "word": "예약", "learned": False}, csrf)
        self.assertEqual(v_del.status_code, 204)
        self.assertEqual(self.client.get(f"/api/daily/progress?day={day}").json()["words"], [])

    def test_daily_push_reminder_registration_and_delete(self):
        keys = generate_vapid_keys()
        with override_settings(
            KLINGO_PUSH_SUBJECT="mailto:admin@example.com",
            KLINGO_PUSH_PUBLIC_KEY=keys["KLINGO_PUSH_PUBLIC_KEY"],
            KLINGO_PUSH_PRIVATE_KEY=keys["KLINGO_PUSH_PRIVATE_KEY"],
        ):
            k_resp = self.client.get("/api/reminder/key")
            self.assertEqual(k_resp.status_code, 200)
            self.assertEqual(k_resp.json()["publicKey"], keys["KLINGO_PUSH_PUBLIC_KEY"])

            csrf = self._register_and_login()
            p256dh = base64.urlsafe_b64encode(b"\x04" + os.urandom(64)).rstrip(b"=").decode("ascii")
            auth_b64 = base64.urlsafe_b64encode(os.urandom(16)).rstrip(b"=").decode("ascii")
            reg = self._api_post(
                "/api/reminder",
                {
                    "time": "09:00",
                    "zone": "Asia/Seoul",
                    "endpoint": "https://fcm.googleapis.com/fcm/send/sample-token",
                    "p256dh": p256dh,
                    "auth": auth_b64,
                },
                csrf,
            )
            self.assertEqual(reg.status_code, 204)
            self.assertIn("klingo-reminder", reg.cookies)

            rem = self._api_delete("/api/reminder", csrf)
            self.assertEqual(rem.status_code, 204)

    def test_rate_limiting_returns_429(self):
        csrf = self._get_csrf()
        for _ in range(20):
            resp = self._api_post(
                "/api/auth/login",
                {"email": "nobody@example.com", "password": "wrongpassword123"},
                csrf,
            )
            self.assertEqual(resp.status_code, 401)
        blocked = self._api_post(
            "/api/auth/login",
            {"email": "nobody@example.com", "password": "wrongpassword123"},
            csrf,
        )
        self.assertEqual(blocked.status_code, 429)
        self.assertEqual(blocked["Retry-After"], "60")
