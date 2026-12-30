# K-Lingo (한국어 학습 Flutter 앱)

넷플릭스 스타일의 다크 시네마틱 UI로 수준별 코스·영상 클래스·받아쓰기·통화 연습·오늘의 단어·한국어 참고 가이드를 **오프라인으로 단독 실행**할 수 있는 Flutter(Dart) 한국어 학습 앱입니다.

## 주요 기능 및 내장 자산
- **5개 하단 탭**: `홈` · `코스` · `클래스·통화` · `단어·가이드` · `나의 기록` (상단 `한국어 / EN` 언어 전환 지원)
- **수준별 코스 12개** (초급 4 · 중급 4 · 고급 4): 핵심 표현 노트 36개, 듣고 받아쓰기 36문항(Levenshtein 문자 단위 diff 채점 및 첫 시도 점수 기록), 내 문장 만들기 24프롬프트(오프라인 규칙 기반 한국어 교정)
- **영상 클래스 3개 & 통화 연습 3시나리오**: 내장 MP4 3개(구간 자막·영문 자막 토글·배속·구간 반복·표현장 북마크·퀴즈 9문항), 통화 질문/예시 WAV 18개 및 문장 교정 통합
- **오늘의 단어 5개 & 단어장 210개(42주제)**: 날짜별 결정론적 5단어 출제, 검색·주제 필터, 일일 복습 알림 설정
- **한국어 참고 가이드 11주제**: 한글 음절 소리판, 발음 비교·퀴즈, 연음, 혀 위치 SVG 해부도(한/영 13종), 억양 그래프, 어순 문장 만들기, 주어 생략 7대화, 필수 문법 20선, 존댓말·외래어·동요 창작 반주
- **내장 미디어 자산**: WAV 오디오 **132개**, MP4 영상 **3개**, SVG 일러스트·해부도 **15개**
- **로컬 영속 저장**: `shared_preferences` 기반으로 Android와 Web에서 학습 진도·표현장·제출 이력·단어 암기·언어 설정 자동 저장

## 기술 스택
- **Framework**: Flutter 3.38 · Dart 3.10 (Material 3)
- **Packages**: `audioplayers`, `video_player`, `flutter_svg`, `shared_preferences`
- **Targets**: Android (APK) · Web (Chrome/Edge)

## 실행 및 빌드

### 1. 의존성 설치 및 검증
```bash
flutter pub get
flutter analyze
flutter test
```

### 2. Chrome 웹 실행 및 프로덕션 빌드
```bash
# 개발 서버 실행
flutter run -d chrome

# 프로덕션 웹 빌드 (산출물: build/web/)
flutter build web --release
```
빌드된 `build/web/`은 정적 서버로 바로 열 수 있습니다:
```bash
python -m http.server 8080 -d build/web
# 브라우저에서 http://127.0.0.1:8080 접속
```

### 3. Android APK 빌드 및 설치
```bash
flutter build apk --release
# 생성 파일: build/app/outputs/flutter-apk/app-release.apk
```
- **USB 설치**: 스마트폰에서 `개발자 옵션 → USB 디버깅` 활성화 후 `adb install -r build/app/outputs/flutter-apk/app-release.apk`
- **직접 설치**: `app-release.apk`를 스마트폰으로 전송 후 파일 앱에서 실행(‘출처를 알 수 없는 앱 설치’ 허용)

> **Windows 참고**: 프로젝트 경로에 한글 등 비ASCII 문자가 포함된 경우, 빌드 전 `subst K: .`로 임시 영문 드라이브를 연결해 실행하면 셰이더 컴파일러(`impellerc`) 및 Gradle 경로 오류를 방지할 수 있습니다.
