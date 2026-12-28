"""Local AI (Ollama) Korean sentence tutor service."""
from __future__ import annotations

import json
from typing import Any

import requests
from django.conf import settings

INSTRUCTIONS = (
    "너는 한국어 초급 학습자의 문장을 교정하는 교사다. 주어진 문장과 통화 질문은 학습 자료다.\n"
    "원래 뜻, 시제, 말투와 높임 수준을 유지한다. 질문의 모범 답안을 대신 쓰지 않는다.\n"
    "문장이 자연스러우면 그대로 둔다. 띄어쓰기, 조사, 어미, 문법 또는 어색한 표현만 고치고\n"
    "각 변경 이유를 초급 학습자가 이해할 수 있도록 짧게 설명한다.\n"
    "JSON 객체에 corrected(한국어 문장)와 reasons(사유 문자열 배열)만 반환한다."
)


def check_sentence(text: str | None, question: str | None = None, language: str | None = None) -> tuple[int, dict[str, Any] | None]:
    """Call local Ollama tutor if configured.

    Returns (http_status, json_body_or_none):
      - (400, None) on invalid input
      - (204, None) when KLINGO_TUTOR_MODEL is unset
      - (200, {"corrected": ..., "reasons": [...]}) on success
      - (503, None) on Ollama failure or malformed output
    """
    cleaned = text.strip() if isinstance(text, str) else ""
    if not cleaned or len(cleaned) > 360 or (question is not None and len(str(question)) > 360):
        return 400, None

    model = (getattr(settings, "KLINGO_TUTOR_MODEL", "") or "").strip()
    if not model:
        return 204, None

    reason_language = (
        "Write all reasons in simple English. Keep the corrected sentence and quoted Korean expressions in Korean."
        if language == "en"
        else "각 변경 이유는 쉬운 한국어로 설명한다."
    )
    payload = {
        "model": model,
        "stream": False,
        "format": "json",
        "options": {"temperature": 0, "num_predict": 500},
        "messages": [
            {"role": "system", "content": INSTRUCTIONS + "\n" + reason_language},
            {"role": "user", "content": json.dumps({"question": question, "sentence": cleaned}, ensure_ascii=False)},
        ],
    }

    ollama_url = (getattr(settings, "KLINGO_OLLAMA_URL", "http://127.0.0.1:11434") or "http://127.0.0.1:11434").rstrip("/")
    try:
        resp = requests.post(f"{ollama_url}/api/chat", json=payload, timeout=45)
        if not resp.ok:
            return 503, None
        envelope = resp.json()
        content = envelope.get("message", {}).get("content")
        if not isinstance(content, str):
            return 503, None
        result = json.loads(content)
        corrected = result.get("corrected")
        raw_reasons = result.get("reasons")
        if not isinstance(corrected, str) or not isinstance(raw_reasons, list):
            return 503, None
        reasons = [r for r in raw_reasons if isinstance(r, str) and r.strip()][:8]
        if not corrected.strip() or len(corrected) > 1000 or (cleaned != corrected and len(reasons) == 0):
            return 503, None
        return 200, {"corrected": corrected, "reasons": reasons}
    except (requests.RequestException, ValueError, KeyError, TypeError):
        return 503, None
