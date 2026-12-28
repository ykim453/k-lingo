# DAY 2 개발일지 - 한·영 이중 언어 학습 화면 및 발음·작문 연습 개선

**날짜**: 2026년 12월 11일  
**목표**: 한국어·영어 UI 언어 전환 기능 구축 및 영문 학습자를 위한 발음 단면도·참고 학습·문장 교정 다국어 지원 완성

---

## 📋 오늘의 목표

1. 상단 헤더에 한국어/English 언어 전환기 및 공통 `i18n.js` 모듈 추가
2. 영문 참고 학습 콘텐츠(`english-guide.js`) 및 영문 라벨 발음기관 단면도 SVG 6종 제작
3. 백엔드 AI 문장 교정(`SentenceTutor.cs`, `CoursePractice.cs`)에 언어(`Language`) 파라미터 연동
4. 홈, 수준별 수업, 영상 클래스, 통화 연습, 오늘의 단어, 로그인·계정 화면 전반의 이중 언어 대응
5. 오프라인 미리보기 빌드(`Tools/build-preview.cjs`)에 새 다국어 스크립트 반영 및 PR #1 병합

---

## ✅ 완료 작업

### 1. 한·영 UI 국제화 모듈 (`wwwroot/i18n.js`, `wwwroot/index.html`)
- URL 쿼리(`?lang=ko|en`) → `localStorage`(`klingo.ui.language`) → `navigator.language` 순으로 언어를 결정하는 `LingoUI` 모듈 구현
- 헤더에 `한국어 / English` 토글 버튼 추가 및 `document.documentElement.lang`, 내비게이션 `aria-label`, 오류 메시지 영문 매핑(`LingoUI.error`), HTML5 폼 필수 입력 커스텀 메시지(`LingoUI.required`) 적용
- 캐시 무효화를 위해 정적 자산 쿼리 버전을 `?v=20261211-practice-languages`로 갱신

### 2. 발음기관 단면도 영문 SVG 6종 및 영문 참고 학습 확장
- `wwwroot/hangul/`에 영문 표기 단면도 6종 추가: `back-en.svg`, `front-en.svg`, `glottis-en.svg`, `lips-en.svg`, `slit-en.svg`, `tip-en.svg`
- `wwwroot/study/english-guide.js`(513줄) 신규 작성으로 한글 자모, 된소리·거센소리, 연음, 발음 위치, 문법, 존댓말·반말, 외래어, 동요 교실 설명을 영어로 제공
- `wwwroot/study/guide.js`, `intonation.js`, `pronouns.js`, `word-order.js`, `courses.js`를 이중 언어 렌더링으로 리팩토링

### 3. AI 문장 교정 및 기본 교정 사유 다국어 지원
- `SentenceTutor.cs`의 `CorrectionRequest`와 `CoursePractice.cs`의 `WritingPost`에 `Language` 필드 추가
- `Language == "en"`일 때 Ollama 시스템 프롬프트에 교정된 한국어 문장과 인용 표현은 한국어로 유지하고 변경 사유만 쉬운 영어로 작성하도록 지시 추가
- `wwwroot/phone/correction.js`에 기본 규칙 교정 사유 영문 매핑(`englishReasons`, `explain`, `modeLabel`) 추가

### 4. 전 화면 이중 언어 UI 및 오프라인 빌드 갱신
- `wwwroot/app.js`, `daily-words.js`, `daily.js`, `watch.js`, `studio.js`, `phone/phone.js`, `design/hotel.js`, `hotel.css`, `learning.css`, `account.js` 전반에 `ui(ko, en)` 적용
- `Tools/build-preview.cjs` 인라인 대상 목록에 `i18n.js`, `study/english-guide.js` 추가
- `project/bilingual-study` 브랜치 작업을 PR #1(`0b41a36`)로 `main`에 병합

---

## 🐛 주요 이슈 및 해결

### 이슈 1: 언어 전환 시 이메일 인증·비밀번호 재설정 토큰 유실
- **문제**: 보안을 위해 URL 해시에서 일회용 토큰을 읽은 즉시 `history.replaceState`로 제거하고 메모리에만 보관하던 구조여서, 인증/재설정 페이지에서 언어를 바꾸면 새로고침 후 토큰이 사라짐
- **해결**: `wwwroot/account.js`에 `Account.hashForLanguage()`를 추가해 언어 전환 리로드 시에만 현재 메모리의 `actionTokens`를 해시 쿼리로 전달하고, `i18n.js`의 언어 전환 핸들러에서 이를 사용하도록 수정

### 이슈 2: 영문 UI에서 작문·통화 교정 사유가 한국어로만 표시되는 문제
- **문제**: UI를 영어로 바꿔도 서버의 Ollama 프롬프트와 기본 교정 규칙 사유가 한국어로 고정되어 있어 영어권 학습자가 교정 이유를 이해하기 어려움
- **해결**: 프론트엔드에서 `language: ui('ko', 'en')`를 API 요청에 포함하고, 서버(`SentenceTutor.cs`) 프롬프트 분기와 클라이언트(`correction.js`) 영문 사유 변환기를 함께 적용함

---

## 📝 코드 구조 (주요 변경 파일)

```
k-lingo/
├── CoursePractice.cs              # WritingPost에 Language 파라미터 추가
├── SentenceTutor.cs               # AI 교정 사유 언어 분기 프롬프트
├── Tools/build-preview.cjs        # i18n.js, english-guide.js 번들 포함
└── wwwroot/
    ├── i18n.js                    # (신규) 한·영 UI 언어 관리 및 오류 메시지 번역
    ├── account.js                 # hashForLanguage() 추가 및 이중 언어 UI
    ├── hangul/*-en.svg (6종)      # (신규) 영문 조음 위치 단면도 SVG
    ├── phone/correction.js        # 기본 교정 사유 영문 변환 및 API language 전달
    └── study/english-guide.js     # (신규) 영문 참고 학습 콘텐츠
```

---

## 💡 배운 점

1. **다국어 전환과 보안 토큰의 조화**: URL에서 민감 토큰을 숨기는 보안 설계와 언어 전환 리로드 같은 UX 흐름이 충돌할 수 있으므로, 전환 지점에서 명시적으로 상태를 이어주는 경계 설계가 필요함
2. **학습 앱의 다국어화 범위**: 단순 버튼 번역을 넘어, 오류 메시지, HTML5 폼 검증 문구, 발음 단면도 이미지, AI 교정 사유까지 일관되게 언어를 맞춰야 실제 외국인 학습자가 막힘없이 사용할 수 있음

---

## 📊 작업 통계

- **기준 커밋**: `28d528c` (`한국어·영어 학습 화면과 발음·작문 연습 개선`), PR #1 병합 `0b41a36`
- **변경 파일 수**: 28개 (신규 8개: `i18n.js`, `english-guide.js`, 영문 단면도 SVG 6종)
- **코드 변경량**: `+1,659`줄 / `-641`줄

---

## 🎯 향후 계획

1. 소셜 로그인 등 추가 인증 수단 및 다중 서버 환경용 공유 Data Protection 키 저장소 검토
2. 수준별 수업 커리큘럼 및 통화 연습 시나리오 확장
3. 배포 환경별 리버스 프록시(Forwarded Headers) 및 운영 모니터링 구성
