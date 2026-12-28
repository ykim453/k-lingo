# DAY 3 개발일지 (2026-12-28)

## 🎯 목표
기존 C# · ASP.NET Core (.NET 10) 백엔드를 **Python 3.12 · Django 5.1** 백엔드로 무손실 전환하여, 기존 Vanilla JS 프론트엔드(`wwwroot/`)·콘텐츠(`Data/`)·MySQL 스키마(`database.sql`)와의 100% 호환성을 유지하고 자동화 테스트 및 컨테이너 배포 구성을 완성한다.

---

## ✅ 완료 작업

### 1. Django 5.1 프로젝트 및 모듈 아키텍처 구축
- `manage.py` (`--generate-push-keys` VAPID 키 생성 유틸리티 포함), `config/`(`settings.py`, `urls.py`, `wsgi.py`) 구성
- 기존 C# 정적 클래스 9개(`Program.cs`, `AccountAuth.cs`, `AccountMail.cs`, `AccountRecovery.cs`, `CoursePractice.cs`, `SentenceTutor.cs`, `MemberVocabulary.cs`, `DailyPush.cs`, `LocalStudy.cs`)의 기능을 역할별 Python 서비스 모듈로 분리 이식:
  - `klingo/db.py`: `PyMySQL`(운영 MySQL 8, `database.sql` 호환) + 로컬/테스트용 SQLite 이중 데이터베이스 어댑터
  - `klingo/middleware.py`: HTTPS 강제, `Cache-Control: no-cache, no-store`·보안 헤더, `64 KB` 본문 제한, `X-KLingo` + `Origin` + `X-CSRF-TOKEN` 검증, IP Fixed-Window Rate Limiting(`429`), DB 오류 `503` 처리
  - `klingo/auth_service.py`: PBKDF2-SHA256 비밀번호 해싱, 5회 실패 15분 잠금, SHA-256 세션 해시, `HttpOnly`/`SameSite=Strict` 서명 쿠키
  - `klingo/mail_service.py` & `klingo/recovery_service.py`: 로컬 `Pickup` 메일함(`GET /api/dev/mail`), Fernet 암호화 `AccountMailOutbox`(Resend API 재시도), 30분 인증 / 15분 재설정 일회용 토큰
  - `klingo/grading.py` & `klingo/course_service.py`: Unicode NFC 정규화 + Levenshtein 편집 거리 받아쓰기 채점(`ROUND_HALF_UP`), `RequestId` 멱등성 및 충돌(`HTTP 409`), `firstScore` 및 최근 20건 이력
  - `klingo/tutor_service.py`: 로컬 Ollama(`127.0.0.1:11434/api/chat`) 연동 및 기본 규칙 교정 폴백
  - `klingo/study_service.py`, `klingo/vocab_service.py`, `klingo/push_service.py`: 영상 퀴즈·표현장, 오늘의 단어, VAPID(`pywebpush`) 복습 알림
  - `klingo/views.py`: 전체 REST API, `/api/health`, `wwwroot/` 정적 자산 서빙

### 2. 기존 C# 파일 정리 및 Python·Docker 환경 구성
- 기존 `*.cs`, `KLingo.csproj`, `appsettings.json`, `Properties/` 제거
- `requirements.txt`(`Django>=5.1,<5.2`, `gunicorn`, `PyMySQL`, `cryptography`, `pywebpush`, `requests`, `tzdata`), `Dockerfile`(`python:3.12-slim` + `gunicorn`), `.gitignore` 업데이트

### 3. 검증 및 테스트 결과
- `python manage.py check`: `System check identified no issues (0 silenced).`
- `python manage.py test -v 2`: **14개 단위·통합 테스트 100% 통과** (`Ran 14 tests ... OK`)
  - 받아쓰기 채점: `"학교에 가요."` vs `"학교에 가요"` → `100점`, `"학교에 가오"` → `83점` + `교체(오 → 요)`, NFD→NFC 정규화, 추가·덜어 쓰기
  - `RequestId` 동일 재전송 멱등성(`200`) 및 다른 답안 충돌(`HTTP 409`), `firstScore` 유지
  - 회원가입 → 이메일 미인증 로그인 차단(`403`) → 개발용 메일함 토큰 인증 → 로그인 → 비밀번호 재설정(기존 세션 폐기) → 로그아웃
  - `X-KLingo` / `Origin` / `X-CSRF-TOKEN` 보안 가드(`403`), IP Rate Limit(`429`), 수업/영상 정답 은닉, 표현장·퀴즈·단어장 CRUD, VAPID 푸시 구독

---

## 💡 회고
- 프론트엔드(`wwwroot/*.js`)를 한 줄도 수정하지 않고 백엔드 런타임을 .NET에서 Python·Django로 전환하면서, API 계약(JSON 키 케이스, HTTP 상태 코드, 쿠키 이름·옵션, 반올림 규칙)을 테스트로 명문화하는 것의 가치를 체감했다.
