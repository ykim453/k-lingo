# API 문서

K-Lingo의 Python 3.12 · Django 5.1 REST API 엔드포인트 상세 설명입니다.

---

## 🔒 공통 보안 및 요청 규칙

모든 `/api/*` 경로에는 `klingo.middleware.KLingoSecurityMiddleware`가 적용됩니다.

- **HTTPS 강제**: `localhost` / loopback 개발 환경 외의 외부 요청은 HTTPS만 허용합니다(미충족 시 `400`).
- **보안 및 캐시 헤더**: 모든 API 응답에 `Cache-Control: no-cache, no-store`, `Pragma: no-cache`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin` 헤더를 설정합니다.
- **요청 크기 제한**: 요청 본문 크기를 `64 KB`(`KLINGO_MAX_BODY_BYTES`)로 제한합니다(초과 시 `413`).
- **변경 요청 보호 (`POST`, `PUT`, `PATCH`, `DELETE`)**:
  - 커스텀 헤더 `X-KLingo: 1` 필수
  - `Origin` 헤더가 존재할 경우 현재 요청의 Scheme·Authority와 일치해야 함
  - CSRF 토큰 헤더 `X-CSRF-TOKEN` 검증 (`GET /api/auth/me`에서 발급한 서명 쿠키 `klingo-csrf`와 상수 시간 비교, 실패 시 `403`, `{ error, code: "csrf" }`)
- **인증 방식**: 서명된 쿠키 기반 세션 인증 (`klingo-member`, `HttpOnly`, `SameSite=Strict`, HTTPS 시 `Secure`, 만료 7일, 서버 `AuthSession` SHA-256 해시 검증)
- **Rate Limiting (IP 기준 Fixed Window, 초과 시 `429`, `Retry-After: 60`)**:
  - `accounts`: 분당 20회 (회원가입, 로그인)
  - `recovery`: 분당 20회 (인증 메일 재발송, 비밀번호 재설정 요청/완료, 이메일 인증 완료)
  - `guest-learning`: 분당 60회 (비회원 퀴즈·받아쓰기·작문·문장 교정)

---

## 🩺 헬스 체크 (Health)

### 서버 및 DB 상태 확인
- **GET** `/api/health`
- **Response**:
  ```json
  {
    "status": "ok",
    "framework": "django",
    "database": "mysql | sqlite"
  }
  ```

---

## 🔐 인증 및 계정 복구 (Auth)

### 현재 세션 및 CSRF 토큰 조회
- **GET** `/api/auth/me`
- **Response**:
  ```json
  {
    "user": { "id": "...", "email": "user@example.com", "displayName": "학습자" },
    "csrfToken": "...",
    "mailPreview": false
  }
  ```
  > 비로그인 상태에서는 `user`가 `null`입니다.

### 회원가입
- **POST** `/api/auth/register` (`RateLimit: accounts`)
- **Body**: `{ email, password, displayName }`
  - `displayName`: 2~40자 (제어문자 불가)
  - `password`: 12~128자 (PBKDF2-SHA256 해싱)
- **Response**: `{ requiresVerification: true, message: string }`
- **오류**: `400` 입력 형식 오류, `409` 이미 로그인 중 또는 중복 이메일, `503` 메일 발송 미설정/실패

### 로그인
- **POST** `/api/auth/login` (`RateLimit: accounts`)
- **Body**: `{ email, password }`
- **Response**: `{ user: { id, email, displayName } }` (서명 세션 쿠키 발급)
- **오류**: `401` 인증 실패(5회 누적 시 15분 잠금), `403` 이메일 미인증(`code: "email_unverified"`)

### 로그아웃
- **POST** `/api/auth/logout` (인증 필요)
- **동작**: 현재 기기의 웹 푸시 구독 제거, 서버 세션 무효화, 인증 쿠키 삭제
- **Response**: `204 No Content`

### 이메일 인증 메일 재발송
- **POST** `/api/auth/resend-verification` (`RateLimit: recovery`)
- **Body**: `{ email }`
- **Response**: `{ message: string }` (계정 존재·상태 여부와 무관하게 동일 메시지 및 최소 500ms 응답 시간 유지, 같은 계정·목적 1분당 1회 제한)

### 이메일 인증 완료
- **POST** `/api/auth/verify-email` (`RateLimit: recovery`)
- **Body**: `{ token }` (64자리 16진수 일회용 토큰, 유효기간 30분)
- **Response**: `{ message: string }`

### 비밀번호 재설정 메일 요청
- **POST** `/api/auth/forgot-password` (`RateLimit: recovery`)
- **Body**: `{ email }`
- **Response**: `{ message: string }` (계정 열거 방지를 위해 동일 메시지 반환)

### 비밀번호 재설정 완료
- **POST** `/api/auth/reset-password` (`RateLimit: recovery`)
- **Body**: `{ token, password }` (토큰 유효기간 15분, 비밀번호 12~128자)
- **동작**: 비밀번호 변경, 실패 횟수·잠금 초기화, 해당 회원의 모든 기존 세션 및 웹 푸시 구독 폐기
- **Response**: `{ message: string }`

### 개발용 메일함 조회 (개발 전용)
- **GET** `/api/dev/mail`
- **조건**: `DJANGO_DEBUG=true` + `KLINGO_MAIL_MODE=Pickup` + 로컬 loopback 요청일 때만 활성화
- **Response**: 최근 10건의 `{ id, to, subject, text, actionUrl, createdAt }[]`

---

## 📚 수준별 수업 · 받아쓰기 · 작문 (Course & Practice)

### 전체 수업 목록 조회
- **GET** `/api/course`
- **Response**: 12개 수업 배열 (`id`, `level`, `title`, `objective`, `topics`, `prompts`, `examples`, `titleEnglish`, `objectiveEnglish`, `notes`, `sentenceCount`, `items: [{ id, audio }]`)
  > 받아쓰기 정답(`answer`)은 응답에 포함하지 않습니다.

### 단일 수업 조회
- **GET** `/api/course/<id>`
- **Response**: 단일 수업 객체 또는 `404 Not Found`

### 내 수업 기록 조회 (회원)
- **GET** `/api/practice/history` (인증 필요)
- **Response**: 최근 20건의 제출 기록 배열 (`requestId`, `lessonId`, `taskId`, `type`, `answer`, `feedback`, `score`, `createdAt`)

### 받아쓰기 채점 (회원 / 비회원)
- **POST** `/api/practice/dictation` (인증 필요, 계정 기록 저장)
- **POST** `/api/guest/practice/dictation` (`RateLimit: guest-learning`, 저장하지 않고 채점 결과만 반환)
- **Body**: `{ requestId: "UUID", itemId: "cafe-1", text: "물 한 잔 주세요." }`
- **채점 로직**: Unicode NFC 정규화, 공백 정리, 끝 문장부호 제거 후 편집 거리(Levenshtein)로 0~100점 계산(`ROUND_HALF_UP`) 및 글자 단위 차이(`교체`, `덜어 쓰기`, `추가`) 반환
- **Response (회원)**: `{ score, firstScore, reference, differences: [{ kind, entered, expected }] }`
- **Response (비회원)**: `{ reference, score, differences }`
- **중복 제출**: 같은 회원이 동일 `requestId`와 동일 답안으로 재요청 시 기존 결과 반환, 다른 답안이면 `409 Conflict`

### 수준별 작문 제출 및 교정 (회원 / 비회원)
- **POST** `/api/practice/writing` (인증 필요, 계정 기록 저장)
- **POST** `/api/guest/practice/writing` (`RateLimit: guest-learning`, 저장하지 않고 피드백만 반환)
- **Body**: `{ requestId: "UUID", lessonId: "basic-cafe", sentences: ["..."], language: "ko" | "en" }`
- **동작**: 각 문장에 대해 로컬 AI(`KLINGO_TUTOR_MODEL`) 호출 시도 후 미설정·실패 시 내장 기본 규칙 교정으로 폴백 (숫자 점수 미부여)
- **Response**: `{ items: [{ original, suggested, reasons: [], mode: "AI 교정 제안" | "기본 교정" }] }`

---

## 🎬 영상 클래스 · 표현장 · 퀴즈 (Lessons & State)

### 영상 클래스 목록 조회
- **GET** `/api/lessons`
- **Response**: 3개 영상 클래스 배열 (`id`, `title`, `topic`, `icon`, `description`, `segments`, `questions: [{ id, text, choices }]`)
  > 퀴즈 정답(`answer`)과 해설(`explanation`)은 응답에 포함하지 않습니다.

### 회원 학습 상태 조회
- **GET** `/api/state` (인증 필요)
- **Response**: `{ saved: number[], progress: [{ contentId, score, completedAt }] }`

### 표현 저장 / 삭제
- **POST** `/api/saved/<int:id>` (인증 필요) — 표현장에 문장(Segment ID) 추가 (`200 OK` / `404 Not Found`)
- **DELETE** `/api/saved/<int:id>` (인증 필요) — 표현장에서 문장 삭제 (`200 OK`)

### 영상 클래스 퀴즈 제출 (회원 / 비회원)
- **POST** `/api/quiz/<int:id>` (인증 필요, 진도 저장)
- **POST** `/api/guest/quiz/<int:id>` (`RateLimit: guest-learning`, 저장하지 않고 채점 결과만 반환)
- **Body**: `{ answers: number[] }`
- **Response**: `{ score, results: [{ correct, answer, explanation }] }`

---

## ✍️ 문장 교정 (Sentence Tutor)

### 단일 문장 교정 (회원 / 비회원)
- **POST** `/api/correction` (인증 필요)
- **POST** `/api/guest/correction` (`RateLimit: guest-learning`)
- **Body**: `{ text: "객실를 예약하고싶어요.", question?: "...", language?: "ko" | "en" }`
- **Response**:
  - `KLINGO_TUTOR_MODEL` 설정 및 Ollama 응답 성공 시: `200 OK`, `{ corrected, reasons: string[] }`
  - `KLINGO_TUTOR_MODEL` 미설정 시: `204 No Content` (프론트엔드에서 내장 기본 규칙 교정 사용)
  - Ollama 호출 실패 시: `503 Service Unavailable`

---

## 🗓️ 오늘의 단어 (Daily Vocabulary)

### 날짜별 외운 단어 조회
- **GET** `/api/daily/progress?day=YYYY-MM-DD` (인증 필요)
- **Response**: `{ day: "YYYY-MM-DD", words: string[] }`

### 외운 단어 체크/해제
- **POST** `/api/daily/progress` (인증 필요)
- **Body**: `{ day: "YYYY-MM-DD", word: "예약", learned: true }`
- **Response**: `204 No Content`

---

## 🔔 웹 푸시 복습 알림 (Daily Reminder)

### VAPID 공개키 조회
- **GET** `/api/reminder/key`
- **Response**: `{ publicKey: string | null }`

### 기기 푸시 알림 등록 / 변경
- **POST** `/api/reminder` (인증 필요)
- **Body**: `{ time: "09:00", zone: "Asia/Seoul", endpoint: "https://...", p256dh: "...", auth: "..." }`
- **검증**: `HH:mm` 형식, IANA 타임존 ID(`zoneinfo`), 허용된 푸시 호스트(`fcm.googleapis.com`, `*.push.services.mozilla.com`, `*.push.apple.com`, `*.notify.windows.com`), 65바이트 P256dh / 16바이트 Auth 키
- **Response**: `204 No Content` (`klingo-reminder` 기기 쿠키 발급)

### 현재 기기 푸시 알림 해제
- **DELETE** `/api/reminder` (인증 필요)
- **Response**: `204 No Content`

---

## 📝 공통 에러 응답 형식

```json
{
  "error": "사용자에게 표시할 오류 메시지",
  "code": "선택적 오류 코드 (csrf, email_unverified 등)"
}
```
