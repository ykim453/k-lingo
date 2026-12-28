# DAY 1 개발일지 - K-Lingo 초기 앱 구축, 호텔 UI 및 한국어 학습 커리큘럼 구현

**날짜**: 2026년 11월 30일  
**목표**: ASP.NET Core 백엔드, MySQL/로컬 이중 저장소, 회원 인증·메일·웹 푸시, 그리고 ‘한국어가 머무는 호텔(The Korean House)’ UI와 전체 한국어 학습 커리큘럼 초기 버전 완성

---

## 📋 오늘의 목표

1. ASP.NET Core (.NET 10) Minimal API 서버 및 MySQL 8 / 로컬 파일 이중 저장 구조 구축
2. 비회원 브라우저 저장(`localStorage`)과 선택 회원 인증(쿠키 세션·이메일 인증·비밀번호 재설정) 구현
3. 수준별 수업 12개(받아쓰기 36문제, 작문 24개), 영상 클래스 3편, 통화 연습, 오늘의 단어 210개, 한글·발음 참고 학습 구현
4. 기본 규칙 기반 한국어 문장 교정 및 선택적 Ollama 로컬 AI 연동 구현
5. ‘한국어가 머무는 호텔(The Korean House)’ 콘셉트 UI 및 커스텀 SVG·음원·영상 자산 통합
6. 자동 검증 스크립트(`Tools/check-*.cjs`) 및 오프라인 미리보기 빌드 도구(`Tools/build-preview.cjs`) 구성

---

## ✅ 완료 작업

### 1. ASP.NET Core 백엔드 및 데이터베이스 설계
- **`KLingo.csproj` / `Program.cs`**: `.NET 10.0`, `MySqlConnector 2.6.2`, `WebPush 1.0.13` 구성, Kestrel 요청 본문 크기 64KB 제한, `localTutor` HttpClient(`http://127.0.0.1:11434/`) 등록
- **`database.sql`**: 회원·인증 테이블(`AppUser`, `AuthSession`, `MemberEmailVerification`, `AccountActionToken`, `AccountMailOutbox`) 및 회원별 기록 테이블(`MemberPracticeAttempt`, `MemberSavedExpressions`, `MemberLearningProgress`, `MemberDailyWords`, `MemberDailyReminder`) 설계
- **`LocalStudy.cs`**: `ConnectionStrings:MySql`이 비어 있을 때 개발용 로컬 파일(`App_Data/accounts.json`, `App_Data/members/{userId}/`)로 동작하는 저장소 구현

### 2. 회원 인증 · 이메일 발송 · 웹 푸시
- **`AccountAuth.cs`**: ASP.NET Core Identity `PasswordHasher`(반복 210,000회), `HttpOnly`/`SameSite=Strict` 7일 쿠키 세션(SHA-256 해시 저장), 5회 로그인 실패 시 15분 잠금, `X-KLingo` + `Origin` + `X-CSRF-TOKEN` 검증, IP별 Rate Limiting(`accounts`, `recovery`, `guest-learning`)
- **`AccountRecovery.cs` / `AccountMail.cs`**: 30분 이메일 인증·15분 비밀번호 재설정 일회용 토큰, 개발용 로컬 메일함(`Pickup` + `/api/dev/mail`) 및 운영용 Resend 아웃박스 대기열(`AccountMailOutbox` + Data Protection 암호화 + 백그라운드 워커 재시도)
- **`DailyPush.cs` / `wwwroot/reminder-sw.js`**: VAPID 키 생성(`--generate-push-keys`), 기기별 푸시 구독 관리 및 20초 주기 백그라운드 발송 서비스

### 3. 한국어 학습 커리큘럼 및 채점·교정 엔진
- **`CoursePractice.cs` / `Data/course.json`**: 초급·중급·고급 각 4개(총 12개) 수업, 핵심 표현 36개, 받아쓰기 36문제(Unicode NFC 정규화 + 편집 거리 점수 계산 + 글자별 차이 표시), `RequestId` 멱등성 및 첫 점수(`firstScore`) 추적
- **`SentenceTutor.cs` / `wwwroot/phone/correction.js`**: 조사·어미·띄어쓰기 내장 규칙 교정 및 선택적 Ollama AI 자유 문장 교정, 브라우저 Web Speech API 음성 입력 지원
- **`Data/lessons.json` / `wwwroot/videos/lesson-1~3.mp4`**: 카페·첫인사·길 찾기 영상 클래스 3편(이중 자막, 구간 반복, 재생 속도, 표현장 저장, 퀴즈)
- **`wwwroot/study/` & `wwwroot/hangul/`**: 기본 자음 14개·모음 10개, 된소리/거센소리, 조음 위치 단면도 SVG 6종, 연음·동화, 강세·억양, 주어 생략·호칭, 어순, 문법 20주제, 외래어·콩글리시, 동요 교실
- **`MemberVocabulary.cs` / `wwwroot/daily-words.js` / `wwwroot/daily.js`**: 42개 주제 210개 생활 단어(42일 주기 하루 5개) 및 날짜별 완료 체크·복습 알림
- **`wwwroot/phone/`**: 호텔 객실 예약, 식당 예약, 친구와 약속 변경 통화 연습 시나리오 및 한국어 음원

### 4. 비회원 브라우저 저장 및 호텔 테마 UI
- **`wwwroot/guest-study.js`**: 로그인 없이 `klingo.guest.study.v1`에 학습 기록 저장, Web Locks API로 다중 탭 쓰기 직렬화, 비회원 무상태 채점 API(`/api/guest/*`) 연동
- **`wwwroot/design/hotel.js`, `hotel.css`, `learning.css`, `korean-house.svg`, `korean-lobby.svg`**: 밤하늘·크림색 건물 히어로, 좌측 층별 내비게이션(체크인→로비→1F 한글→2F 문장→3F 대화→4F 단어→체크아웃), 모션 토글 및 `prefers-reduced-motion` 반영

### 5. 검증 및 빌드 도구
- **`Tools/`**: `check-guests.cjs`, `check-members.cjs`, `check-account-email.cjs`, `check-course-content.cjs`, `Generate-CourseAudio.ps1`, `build-preview.cjs`, `offline-practice.js`

---

## 🛠 기술 스택 선정

- **Backend**: C# / ASP.NET Core (.NET 10.0), MySqlConnector 2.6.2, WebPush 1.0.13
- **Database / Storage**: MySQL 8.0 (운영), JSON 로컬 파일 (개발), `localStorage` + Web Locks (비회원)
- **Frontend**: Vanilla JavaScript (ES6+), HTML5, CSS3, Custom SVG, Service Worker, Web Speech API
- **외부 연동 (선택)**: Resend Email API (이메일 발송), Ollama Local API (AI 문장 교정)

---

## 🐛 주요 이슈 및 해결

### 이슈 1: 비회원·회원 저장 공간 분리 및 계정 전환 중 비동기 요청 충돌
- **문제**: 로그인 없이 브라우저에 기록을 남기다가 로그인·로그아웃할 때 이전 상태의 비동기 요청이 새 저장 공간에 섞일 위험이 있음
- **해결**: `Account.version` 리비전 카운터와 `changing` 플래그를 도입하고, `storage` 이벤트로 다중 탭 간 상태 변경을 전파하며 `guest-study.js`에서 Web Locks로 쓰기를 직렬화함

### 이슈 2: 중복 제출 및 동시 계정 복구 요청 정합성
- **문제**: 받아쓰기·작문 재전송 시 중복 기록이 쌓이거나, 동시 비밀번호 재설정 시 토큰 중복 사용 가능성
- **해결**: `(UserId, RequestId)` 유니크 키와 답안 비교(`409 Conflict`)로 멱등성을 보장하고, 계정 복구 트랜잭션의 행 잠금 순서를 `AppUser → AccountActionToken`으로 통일함

---

## 📝 코드 구조

```
k-lingo/
├── Program.cs / AccountAuth.cs / AccountRecovery.cs / AccountMail.cs
├── CoursePractice.cs / SentenceTutor.cs / MemberVocabulary.cs / DailyPush.cs / LocalStudy.cs
├── Data/ (course.json, lessons.json)
├── Tools/ (검증·오프라인 빌드·음원 합성 스크립트)
├── database.sql / KLingo.csproj / appsettings.json
└── wwwroot/ (HTML/CSS/JS, design/, hangul/, phone/, study/, videos/)
```

---

## 💡 배운 점

1. **보안 기본값의 중요성**: 쿠키 속성(`HttpOnly`, `SameSite=Strict`), CSRF + `Origin` 이중 검사, 해시 기반 세션·토큰 저장, 아웃박스 암호화를 초기 구조부터 함께 설계하는 것이 유지보수에 유리함
2. **비회원·회원 하이브리드 아키텍처**: 동일한 서버 채점 로직을 회원 저장 경로와 비회원 무상태 경로로 분리하면 코드 중복 없이 즉각적인 체험 경험을 제공할 수 있음

---

## 📊 작업 통계

- **기준 커밋**: `007e521` (`Initial K-Lingo app with hotel UI and Korean learning curriculum`)
- **변경 파일 수**: 197개 (코드, 데이터, SVG, WAV 음원, MP4 영상 포함)
- **코드 변경량**: `+6,330`줄

---

## 🎯 내일 계획

1. 한국어·영어 이중 언어 UI 전환 기능(`i18n.js`) 도입
2. 영문 학습자를 위한 참고 학습 가이드, 발음기관 단면도 영문 SVG, AI 교정 사유 영어 지원 추가
3. 발음·작문 연습 UI 및 접근성 개선
