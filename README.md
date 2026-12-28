# 🏨 K-Lingo

> **"한국어가 머무는 호텔(The Korean House), 한글부터 일상 대화까지"**

Python 3.12 · Django 5.1 기반의 한국어 영상·받아쓰기·작문·회화 학습 웹 애플리케이션입니다.  
회원가입 없이 브라우저에서 바로 시작할 수 있으며, 로그인하면 기기 간 학습 기록 동기화와 웹 푸시 복습 알림을 이용할 수 있습니다.

- 🌐 **라이브 데모**: https://k-lingo-korean-house.buzzytune8193.chatgpt.site/

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-5.1-092E20?logo=django&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla_ES6+-F7DF1E?logo=javascript&logoColor=black)
![WebPush](https://img.shields.io/badge/WebPush-VAPID-0A66C2)

<p align="center">
  <img src="./screenshot/kl-home.png" width="49%" />
  <img src="./screenshot/kl-courses.png" width="48%" />
</p>

---

## 💡 프로젝트 소개

**K-Lingo**는 **‘한국어가 머무는 호텔(The Korean House)’** 콘셉트로, 한글 입문부터 수준별 받아쓰기·작문·영상 쉐도잉·통화 연습·오늘의 단어까지 한곳에서 학습할 수 있는 웹 앱입니다.

### 핵심 컨셉

- **층별 학습 여정**: 체크인 → 로비 → 1F 한글·발음 → 2F 수준별 문장 → 3F 대화·영상 → 4F 오늘의 단어로 이어지는 호텔 테마 UX
- **로그인 없는 즉시 학습 + 선택 회원제**: 비회원은 브라우저(`localStorage` + Web Locks)에 기록하고, 로그인 시 MySQL/SQLite 서버 계정 기록으로 전환
- **한·영 이중 언어 학습**: 상단 토글로 UI, 참고 학습, 발음기관 단면도 SVG, 문장 교정 사유까지 한국어/영어 전환 지원
- **듣기·말하기·쓰기 통합 연습**: 수준별 수업 12개, 받아쓰기 36문제, 작문 24개, 핵심 표현 36개, 생활 단어 210개, 문법 20주제(예문 60개·문제 20개) 제공

---

## 🎯 프로젝트 특징

### 기술적 특징

| 특징 | 설명 |
| --- | --- |
| **Python 3.12 · Django 5.1 백엔드** | 인증·복구·메일·채점·교정·단어·푸시 API를 서비스 모듈(`klingo/*_service.py`)로 명확하게 분리 구성 |
| **이중 저장소 아키텍처** | 운영용 MySQL 8.0(`PyMySQL`, `database.sql` 스키마 100% 호환)과 로컬·테스트용 SQLite 자동 전환 지원 |
| **비회원·회원 하이브리드 저장** | 비회원은 무상태 채점 API(`/api/guest/*`)와 브라우저 `localStorage` + Web Locks API로 다중 탭 동시 저장 보호 |
| **보안 중심 회원 인증** | PBKDF2-SHA256 비밀번호 해싱, `HttpOnly`/`SameSite=Strict` 서명 세션 쿠키, CSRF + `Origin` + `X-KLingo` 검사, 5회 실패 잠금, IP Rate Limiting |
| **아웃박스 메일 & VAPID 웹 푸시** | Fernet 암호화 `AccountMailOutbox`(Resend API 재시도) 및 `pywebpush` 기반 매일 복습 웹 푸시 |
| **편집 거리 채점 & 하이브리드 교정** | Unicode NFC 정규화 + Levenshtein 편집 거리 받아쓰기 채점, `RequestId` 멱등성(`HTTP 409`), 내장 규칙 + 선택적 로컬 AI(Ollama) 교정 |

### 사용자 경험 특징

- **모션 제어 및 접근성**: 스크롤 등장, 별·창문 불빛, 마우스 패럴랙스 모션을 상단 버튼으로 켜고 끌 수 있으며 OS `prefers-reduced-motion` 설정 자동 반영
- **반응형 층별 내비게이션**: 데스크톱 좌측 층별 레일 메뉴와 모바일 하단 빠른 이동 도크 제공
- **한·영 즉시 전환**: 외국인 학습자를 위한 영어 UI, 영문 발음기관 단면도, 영어 교정 사유 제공
- **서버 없는 오프라인 체험판**: `Tools/build-preview.cjs`로 단일 HTML(`KLingo-preview.html`) 빌드 가능

---

## ⏱️ 개발 기간

**2026.11.30 ~ 2026.12.28** (초기 구축 → 한·영 이중 언어 확장 → Python 3.12 · Django 5.1 백엔드 전환)

---

## 🛠 사용 기술

### Frontend

| 기술명 | 설명 |
| --- | --- |
| ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black) | Vanilla JavaScript (ES6+) — 프레임워크 없는 경량 해시 라우팅 SPA |
| ![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white) | 시맨틱 마크업, `<dialog>`, 접근성 ARIA 속성 |
| ![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white) | 커스텀 호텔 테마(`hotel.css`, `learning.css`, `studio.css`), 반응형 레이아웃 |
| ![SVG](https://img.shields.io/badge/SVG-FFB13B?logo=svg&logoColor=black) | 직접 구현한 호텔·로비 일러스트 및 조음 위치 단면도 SVG (국문/영문 각 6종) |
| ![Web APIs](https://img.shields.io/badge/Web_APIs-0A66C2) | `localStorage`, Web Locks API, Service Worker, Push API, Web Speech API |

### Backend & Database

| 기술명 | 설명 |
| --- | --- |
| ![Python](https://img.shields.io/badge/Python_3.12-3776AB?logo=python&logoColor=white) | Python 3.12, `unicodedata`, `zoneinfo`, `decimal`, 표준 암호화·해시 |
| ![Django](https://img.shields.io/badge/Django_5.1-092E20?logo=django&logoColor=white) | Django 5.1, PBKDF2-SHA256 Password Hasher, 커스텀 보안 미들웨어, `gunicorn` WSGI |
| ![MySQL](https://img.shields.io/badge/MySQL_8.0-4479A1?logo=mysql&logoColor=white) | 관계형 DB (`PyMySQL`) — 운영용 MySQL 8.0 및 로컬·테스트용 SQLite 동일 스키마 지원 |
| ![WebPush](https://img.shields.io/badge/WebPush-0A66C2) | `pywebpush` + `cryptography` — VAPID 키 생성·구독 관리·푸시 알림 발송 |

### 외부 연동 및 도구 (선택)

| 기술명 | 설명 |
| --- | --- |
| ![Resend](https://img.shields.io/badge/Resend_API-000000?logo=resend&logoColor=white) | 이메일 인증·비밀번호 재설정 메일 발송 (개발 시 로컬 `Pickup` 메일함 지원) |
| ![Ollama](https://img.shields.io/badge/Ollama-111111) | 로컬 AI(`127.0.0.1:11434/api/chat`) 연동 자유 문장 교정 (미설정 시 기본 규칙 자동 사용) |
| ![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white) | `python:3.12-slim` + `gunicorn` 기반 프로덕션 컨테이너 이미지 |

---

## 📄 주요 기능

### 🏨 호텔 테마 홈 & 한·영 이중 언어 UI

- **The Korean House 홈**: 남색 밤하늘·크림색 호텔 건물 히어로와 7개 층(체크인, 로비, 1F~4F, 체크아웃) 섹션
- **실시간 한·영 전환**: 상단 `한국어 / English` 버튼으로 전 화면 UI, 참고 학습, 발음 단면도, 교정 사유 언어 전환
- **모션 제어**: 상단 `모션 켜짐/꺼짐` 토글 및 브라우저 저장

<details>
<summary>📸 스크린샷 보기</summary>

#### 호텔 홈 화면 (한국어 / English)

<p align="center">
  <img src="./screenshot/kl-home.png" width="49%" />
  <img src="./screenshot/kl-home-en.png" width="48%" />
</p>

</details>

### 📚 수준별 수업 · 받아쓰기 · 작문

- **초급·중급·고급 12개 수업**: 초급(한 문장 4개), 중급(두 문장 4개), 고급(세 문장 4개) 및 수준별 필터
- **핵심 표현 노트**: 수업별 핵심 표현 설명 3개와 한영 예문 총 36개 제공
- **음성 받아쓰기 (36문제)**: 한국어 합성 음성을 듣고 입력하면 Unicode NFC 정규화 + 편집 거리로 점수와 글자별 차이(`교체`, `덜어 쓰기`, `추가`) 표시, 첫 점수(`firstScore`)와 최근 점수 비교, `requestId` 멱등성 및 충돌(`HTTP 409`) 보장
- **수준별 작문 (24개 지시)**: 문장별 AI 또는 기본 규칙 교정 제안과 이유 제공 (최근 20개 제출 기록 조회)

<details>
<summary>📸 스크린샷 보기</summary>

#### 수준별 수업 목록 & 수업 상세 (카페에서 한 문장)

<p align="center">
  <img src="./screenshot/kl-courses.png" width="49%" />
  <img src="./screenshot/kl-course-detail.png" width="48%" />
</p>

</details>

### 🔤 한글·발음 참고 학습 & 동요 교실

- **한글 첫걸음**: 기본 자음 14개·모음 10개 소리 듣기 및 조합 원리
- **발음기관 단면도**: 6개 조음 위치 단면도 SVG(국문/영문)와 달·딸·탈 된소리·거센소리 소리 퀴즈
- **문법·어순·대화 원리**: 연음·동화, 강세·억양, 주어 생략·호칭(7개 대화 장면), 영어·한국어 어순(7개 수업), 문법 20주제(예문 60개·문제 20개), 존댓말·반말, 외래어·콩글리시
- **동요 교실**: 원 게시자 YouTube 재생·원곡 링크 및 자체 제작 ‘가나다 한 걸음’ 로컬 반주·가사 재생

<details>
<summary>📸 스크린샷 보기</summary>

#### 한글 첫걸음 & 발음기관 단면도

<p align="center">
  <img src="./screenshot/kl-guide-letters.png" width="49%" />
  <img src="./screenshot/kl-guide-mouth.png" width="48%" />
</p>

</details>

### 🎬 영상 클래스 · 표현장 · 퀴즈

- **영상 클래스 3편**: 카페에서 주문하기, 처음 만나 인사하기, 지하철역 길 묻기 (30초 장면 카드 영상, 한국어 음성)
- **쉐도잉 도구**: 한·영 이중 자막 토글, 문장별 구간 반복, 재생 속도 조절(`0.75×`, `1×`, `1.25×`)
- **표현장 & 퀴즈**: 마음에 드는 문장을 표현장에 저장·복습하고, 수업별 3문제 퀴즈로 학습 진도 기록

<details>
<summary>📸 스크린샷 보기</summary>

#### 영상 클래스 목록 & 학습 화면

<p align="center">
  <img src="./screenshot/kl-library.png" width="49%" />
  <img src="./screenshot/kl-learn.png" width="48%" />
</p>

</details>

### 📞 한국어 통화 연습 & 내 문장 교정

- **상황별 통화 연습**: 호텔 객실 예약, 식당에 자리 예약, 친구와 약속 변경 3상황 (상황별 한국어 질문·예시 음원 각 3개, 내 답변 녹음·다시 듣기)
- **내 문장 교정**: 내장 조사·어미·띄어쓰기 규칙 교정 + 선택적 로컬 AI(Ollama) 자유 문장 교정
- **한국어 음성 입력**: 지원 브라우저에서 Web Speech API로 말한 문장을 받아쓴 뒤 바로 교정

<details>
<summary>📸 스크린샷 보기</summary>

#### 통화 연습 & 내 문장 교정

<p align="center">
  <img src="./screenshot/kl-phone.png" width="49%" />
  <img src="./screenshot/kl-correct.png" width="48%" />
</p>

</details>

### 🗓️ 오늘의 단어 5개 & 복습 알림

- **210개 생활 단어**: 42개 주제, 하루 5개씩 42일 주기 제공 + 전체 단어장 검색·주제 필터·페이지 이동
- **날짜별 완료 기록**: 기기 현지 날짜 기준으로 외운 단어 체크(회원 DB / 비회원 브라우저 저장)
- **매일 복습 알림**: 현지 시각 선택 시 비회원은 탭 내 알림, 회원은 VAPID 웹 푸시로 탭을 닫아도 알림 수신 가능

<details>
<summary>📸 스크린샷 보기</summary>

#### 오늘의 단어 5개

![오늘의 단어 5개](./screenshot/kl-daily.png)

</details>

### 🔐 비회원 브라우저 저장 & 선택 회원 인증

- **비회원 즉시 이용**: 로그인 없이 모든 학습 기능 사용, `klingo.guest.study.v1` 저장소에 보관 (회원 기록과 자동 병합하지 않음)
- **회원가입 · 이메일 인증 · 비밀번호 재설정**: 12~128자 비밀번호, 30분 인증 링크 / 15분 재설정 링크, 재설정 시 모든 기존 세션·푸시 구독 폐기
- **개발용 로컬 메일함**: 로컬 개발 환경(`DJANGO_DEBUG=true` + `KLINGO_MAIL_MODE=Pickup`)에서 실제 메일 발송 없이 인증·재설정 흐름 검증 가능

<details>
<summary>📸 스크린샷 보기</summary>

#### 로그인 및 비회원 안내 화면

![로그인 화면](./screenshot/kl-login.png)

</details>

---

## 🎨 UI/UX 특징

### The Korean House 디자인 시스템

- **컬러 팔레트**: 남색 밤하늘(`#102f4b`), 따뜻한 크림색 건물, 골드 포인트(`#f6cf7b`)로 차분한 학습 분위기 연출
- **커스텀 일러스트**: 호텔 외관(`korean-house.svg`), 로비(`korean-lobby.svg`), 조음 위치 단면도 12종(국·영문)을 벡터 SVG로 직접 구성
- **접근성 고려**: `skip-link`, `aria-live="polite"`, `aria-current="location"`, 키보드 포커스 관리, `prefers-reduced-motion` 지원

---

## 🚀 시작하기

### 필수 요구사항

- Python 3.12+
- (선택) MySQL 8.0 — 미설정 시 로컬 SQLite DB(`App_Data/klingo.sqlite3`)로 즉시 실행
- (선택) Docker — 컨테이너 배포용
- (선택) Ollama — 로컬 AI 자유 문장 교정용

### 설치 및 실행

```bash
# 저장소 클론
git clone https://github.com/ykim453/k-lingo.git
cd k-lingo

# 가상환경 생성 및 패키지 설치
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# 테스트 및 서버 실행 (기본 주소: http://127.0.0.1:8000)
python manage.py check
python manage.py test
python manage.py runserver 127.0.0.1:8000
```

> `wwwroot/index.html`을 파일로 직접 열지 말고 실행된 서버 주소(`http://127.0.0.1:8000`)로 접속하세요.  
> 기본 개발 모드(`DJANGO_DEBUG=true`)에서는 **개발용 메일함(`KLINGO_MAIL_MODE=Pickup`)**이 활성화되어 있어 실제 메일을 보내지 않고 화면의 **개발용 메일함**에서 인증 링크를 확인할 수 있습니다.

### 환경 변수 설정 (선택)

운영용 MySQL, 실제 이메일 발송(Resend), 웹 푸시(VAPID), 로컬 AI(Ollama)를 사용할 경우 아래 환경 변수를 설정합니다.

```env
DJANGO_DEBUG=false
DJANGO_SECRET_KEY=replace-with-strong-random-secret
DJANGO_ALLOWED_HOSTS=k-lingo.example.com

# MySQL 8 (미설정 시 SQLite 사용)
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=klingo
MYSQL_USER=klingo
MYSQL_PASSWORD=YOUR_PASSWORD

# 이메일 발송 (Disabled | Pickup | Resend)
KLINGO_MAIL_MODE=Resend
KLINGO_MAIL_PUBLIC_BASE_URL=https://k-lingo.example.com
KLINGO_MAIL_FROM=K-Lingo <accounts@k-lingo.example.com>
KLINGO_MAIL_RESEND_API_KEY=YOUR_RESEND_API_KEY

# 웹 푸시 (VAPID)
KLINGO_PUSH_SUBJECT=mailto:admin@k-lingo.example.com
KLINGO_PUSH_PUBLIC_KEY=YOUR_VAPID_PUBLIC_KEY
KLINGO_PUSH_PRIVATE_KEY=YOUR_VAPID_PRIVATE_KEY

# 로컬 AI 교정 (Ollama)
KLINGO_TUTOR_MODEL=YOUR_OLLAMA_KOREAN_MODEL
```

> MySQL 사용 시 `database.sql` 전체를 먼저 실행해야 합니다. VAPID 키는 `python manage.py --generate-push-keys`로 생성할 수 있으며, 자세한 운영·메일·푸시·검증 절차는 [운영 가이드](./docs/운영_가이드.md)를 참고하세요.

---

## 📁 프로젝트 구조

```
k-lingo/
├── manage.py                  # Django CLI 진입점 및 --generate-push-keys 유틸리티
├── requirements.txt           # Python 3.12 · Django 5.1 의존성 정의
├── Dockerfile                 # python:3.12-slim + gunicorn 프로덕션 컨테이너
├── database.sql               # MySQL 8 테이블 스키마 (회원·세션·아웃박스·학습 기록)
├── config/
│   ├── settings.py            # Django 설정 (보안, MySQL/SQLite, 메일, 푸시, Ollama)
│   ├── urls.py                # API 및 wwwroot 정적 자산 URL 라우팅
│   └── wsgi.py                # Gunicorn WSGI 진입점
├── klingo/
│   ├── db.py                  # PyMySQL(MySQL 8) / SQLite 이중 데이터베이스 어댑터
│   ├── middleware.py          # HTTPS, Origin, X-KLingo, CSRF, 64KB 제한, Rate Limiting 미들웨어
│   ├── views.py               # 전체 REST API 뷰 및 wwwroot 정적 파일 서빙
│   ├── auth_service.py        # PBKDF2-SHA256 인증, 서명 쿠키 세션, 실패 잠금
│   ├── mail_service.py        # 개발용 Pickup 메일함 및 Fernet 암호화 Resend 아웃박스
│   ├── recovery_service.py    # 이메일 인증·비밀번호 재설정 일회용 토큰 처리
│   ├── course_service.py      # 수업·영상 데이터 로더, RequestId 멱등성·충돌(409) 저장소
│   ├── grading.py             # Unicode NFC + Levenshtein 받아쓰기 채점 및 기본 규칙 교정
│   ├── tutor_service.py       # 로컬 AI(Ollama) 한국어 문장 교정 연동
│   ├── study_service.py       # 회원 표현장 및 영상 퀴즈 진도 저장소
│   ├── vocab_service.py       # 회원별 날짜별 외운 단어 저장소
│   ├── push_service.py        # VAPID 키 생성, 구독 관리 및 pywebpush 알림 발송
│   └── tests.py               # Django 단위·통합 테스트 스위트
├── Data/
│   ├── course.json            # 수준별 수업 12개, 표현 노트 36개, 받아쓰기 36문제, 작문 24개
│   └── lessons.json           # 영상 클래스 3편 자막·구간·퀴즈 데이터
├── Tools/                     # QA 검증 스크립트, 음원 생성기, 오프라인 HTML 빌드 도구
├── wwwroot/                   # 기존 Vanilla JS 프론트엔드·SVG·음원·영상 자산 (100% 호환)
├── docs/                      # 상세 문서 (API, 개발일지, 트러블슈팅, 운영 가이드)
└── screenshot/                # 주요 화면 스크린샷
```

---

## ✨ 주요 기능 요약

| 기능 | 기술적 특징 |
| --- | --- |
| 호텔 테마 홈 & 다국어 UI | 커스텀 SVG, 층별 스크롤 추적, 모션 토글, 한·영 실시간 전환 (`i18n.js`) |
| 수준별 수업 · 받아쓰기 · 작문 | NFC 정규화 + Levenshtein 편집 거리 채점, `RequestId` 멱등성(`409`), 첫 점수 추적 |
| 한글·발음 참고 학습 | 국·영문 조음 단면도 SVG 12종, 자모·연음·억양·문법 20주제·동요 교실 |
| 영상 클래스 & 표현장 | 30초 장면 영상, 이중 자막, 구간 반복, 배속 조절, 표현장 저장 및 퀴즈 |
| 통화 연습 & 문장 교정 | 상황별 음원·녹음, Web Speech 음성 입력, 규칙 교정 + 선택적 Ollama AI 교정 |
| 오늘의 단어 & 웹 푸시 | 210단어 42일 순환, 날짜별 완료 체크, VAPID `pywebpush` 알림 발송 |
| 비회원·회원 인증 아키텍처 | `localStorage` + Web Locks, PBKDF2-SHA256 세션 쿠키, CSRF/Origin 보호, Resend 아웃박스 |

---

## 📚 상세 문서

- [API 문서](./docs/API.md) - Django 5.1 REST API 엔드포인트 및 보안 규칙 상세
- [개발일지 요약](./docs/개발일지%20요약.md) - 전체 개발 일정 및 핵심 요약
- [DAY 1 개발일지](./docs/DAY1_개발일지.md) - 초기 앱 구축, 호텔 UI, 전체 한국어 커리큘럼
- [DAY 2 개발일지](./docs/DAY2_개발일지.md) - 한·영 이중 언어 UI 및 발음·작문 연습 개선
- [DAY 3 개발일지](./docs/DAY3_개발일지.md) - ASP.NET Core → Python 3.12 · Django 5.1 백엔드 전환 및 테스트 검증
- [트러블 슈팅](./docs/트러블슈팅.md) - 동시성·멱등성·아웃박스 메일·다국어 토큰·백엔드 마이그레이션 이슈 해결
- [운영 및 검증 가이드](./docs/운영_가이드.md) - MySQL/SQLite, Resend 메일, VAPID 푸시, Ollama, Docker, QA 스크립트

---

## 📜 미디어 출처 및 저작권

- 발음기관 단면도는 Ish shwar와 Rohieb의 [Places of articulation](https://commons.wikimedia.org/wiki/File:Places_of_articulation.svg)을 원도로 삼아 한국어·영어 표기, 접촉점, 혀 윤곽을 추가했으며 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)으로 제공합니다.
- 수업 문법 설명은 국립국어원 한국어기초사전의 용법을 참고해 자체 예문으로 구성했습니다.
- 교육용 음성은 한국어 합성 음성이며, 동요의 상업 음원과 넷플릭스 영상·자막은 프로젝트에 복제하지 않습니다. (넷플릭스 학습 메뉴는 외부 Chrome 확장 Trancy 및 시청 페이지 링크만 제공)

---

## 🎯 프로젝트 성과

- ✅ 기존 Vanilla JS 프론트엔드(`wwwroot/`)와 API 계약을 100% 유지하면서 백엔드를 **Python 3.12 · Django 5.1**로 무손실 전환
- ✅ 로그인 없이 바로 학습 가능한 비회원 모드와 선택 회원제(이메일 인증·복구·DB 분리)의 공존 아키텍처 완성
- ✅ 수준별 수업 12개, 받아쓰기 36문제, 작문 24개, 영상 클래스 3편, 통화 연습 3상황, 생활 단어 210개, 참고 학습까지 전 커리큘럼 구현
- ✅ MySQL 8(`PyMySQL`)과 로컬/테스트용 SQLite 이중 어댑터 및 Django 자동화 테스트 스위트(`klingo/tests.py`) 구축

---

## 💡 배운 점

- **이종 백엔드 마이그레이션과 API 계약 호환성**: 프론트엔드 코드를 수정하지 않고 C# ASP.NET Core에서 Python Django 5.1로 전환하면서, JSON 스키마·쿠키 속성·CSRF/Origin 가드·반올림 규칙(`ROUND_HALF_UP`)까지 세밀하게 일치시키는 경험
- **보안과 사용자 경험의 균형**: 로그인 장벽을 없애면서도, 회원 전환 시 PBKDF2-SHA256·CSRF·`Origin`·세션 해시·잠금·Fernet 아웃박스 암호화 등 실서비스 수준의 보안 경계를 설계하는 방법
- **동시성과 멱등성 설계**: 브라우저 다중 탭(Web Locks, `storage` 이벤트)과 서버 DB 트랜잭션(`RequestId` 유니크 키, `HTTP 409` 충돌 검출, `FOR UPDATE` 잠금 순서 통일)의 일관성 확보

---

**개발 기간**: 2026년 11월 30일 ~ 12월 28일
