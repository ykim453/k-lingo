"""Dictation grading (Unicode NFC + Levenshtein) and built-in Korean rule-based correction."""
from __future__ import annotations

import re
import unicodedata
from decimal import Decimal, ROUND_HALF_UP


def normalize_dictation(text: str) -> str:
    """Normalize Hangul to NFC, collapse whitespace, strip trailing punctuation."""
    nfc = unicodedata.normalize("NFC", text).strip()
    collapsed = re.sub(r"\s+", " ", nfc)
    return collapsed.rstrip(".!?。！？").rstrip()


def grade_dictation(user_input: str, target: str) -> tuple[int, list[dict[str, str]]]:
    """Compare normalized input against target using Levenshtein edit distance.

    Returns (score: 0..100, differences: [{kind, entered, expected}]).
    """
    a = normalize_dictation(user_input)
    b = normalize_dictation(target)
    m, n = len(a), len(b)

    cost = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        cost[i][0] = i
    for j in range(n + 1):
        cost[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            sub_cost = 0 if a[i - 1] == b[j - 1] else 1
            cost[i][j] = min(
                cost[i - 1][j - 1] + sub_cost,
                cost[i - 1][j] + 1,
                cost[i][j - 1] + 1,
            )

    differences: list[dict[str, str]] = []
    x, y = m, n
    while x > 0 or y > 0:
        if x > 0 and y > 0 and cost[x][y] == cost[x - 1][y - 1] + (0 if a[x - 1] == b[y - 1] else 1):
            if a[x - 1] != b[y - 1]:
                differences.append({"kind": "교체", "entered": a[x - 1], "expected": b[y - 1]})
            x -= 1
            y -= 1
        elif x > 0 and cost[x][y] == cost[x - 1][y] + 1:
            x -= 1
            differences.append({"kind": "덜어 쓰기", "entered": a[x], "expected": ""})
        else:
            y -= 1
            differences.append({"kind": "추가", "entered": "", "expected": b[y]})

    differences.reverse()
    denom = max(1, max(m, n))
    raw_score = Decimal(100) * (Decimal(1) - Decimal(cost[m][n]) / Decimal(denom))
    score = int(raw_score.quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    return score, differences


_PARTICLE_NOUNS = (
    "객실|호텔|방|자리|예약|식당|시간|저녁|친구|학교|한국어|커피|물|밥|책|차|사과|스테이크"
)
_PARTICLE_RE = re.compile(rf"(?<![가-힣])({_PARTICLE_NOUNS})([을를은는이가])(?=$|[\s.!?,])")


def basic_correction(user_input: str) -> dict[str, object]:
    """Rule-based Korean spelling, spacing, and particle correction fallback."""
    current = unicodedata.normalize("NFC", user_input)
    reasons: list[str] = []

    def fix(pattern: str, replacement: str, reason: str) -> None:
        nonlocal current
        nxt = re.sub(pattern, replacement, current)
        if nxt != current:
            current = nxt
            reasons.append(reason)

    fix(r"([가-힣]+고)(싶(?:어요|습니다|어|다))", r"\1 \2", "희망을 나타내는 ‘-고 싶다’는 띄어 써요.")
    fix(r"되요(?=$|[\s.!?])", "돼요", "‘되어요’를 줄이면 ‘돼요’예요.")
    fix(r"됬", "됐", "‘되었’의 준말은 ‘됐’이에요.")
    fix(r"([갈할])께요", r"\1게요", "약속을 나타내는 어미는 ‘-ㄹ게요’로 써요.")
    fix(r"([갈올할볼될쉴])(?:꺼예요|거예요)", r"\1 거예요", "예정을 나타내는 ‘거’는 앞말과 띄어 써요.")
    fix(r"몇일", "며칠", "날짜나 날의 수를 물을 때 ‘며칠’이라고 써요.")
    fix(r"아니예요", "아니에요", "‘아니다’의 공손한 말은 ‘아니에요’예요.")

    def _fix_particle(match: re.Match[str]) -> str:
        noun = match.group(1)
        particle = match.group(2)
        has_final = (ord(noun[-1]) - ord("가")) % 28 != 0
        if particle in ("을", "를"):
            right = "을" if has_final else "를"
        elif particle in ("은", "는"):
            right = "은" if has_final else "는"
        else:
            right = "이" if has_final else "가"
        if right != particle:
            reasons.append(f"‘{noun}’의 받침 유무에 맞는 조사는 ‘{right}’입니다.")
        return noun + right

    current = _PARTICLE_RE.sub(_fix_particle, current)

    deduped = list(dict.fromkeys(reasons))
    return {
        "original": user_input,
        "suggested": current,
        "reasons": deduped,
        "mode": "기본 교정",
    }
