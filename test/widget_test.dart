import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:k_lingo_flutter/main.dart';
import 'package:k_lingo_flutter/services/audio_service.dart';
import 'package:k_lingo_flutter/services/content_repository.dart';
import 'package:k_lingo_flutter/services/study_store.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _FakeAudioService implements AudioPlaybackService {
  final List<String> played = [];

  @override
  Future<bool> playAsset(String assetRelativePath) async {
    played.add(assetRelativePath);
    return true;
  }

  @override
  Future<void> stop() async {}

  @override
  void dispose() {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  Future<({StudyStore store, _FakeAudioService audio})> pumpApp(
    WidgetTester tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final store = StudyStore(prefs);
    final audio = _FakeAudioService();
    final catalog = await tester.runAsync(() => ContentRepository().loadCatalog());

    await tester.binding.setSurfaceSize(const Size(430, 932));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(
      KLingoApp(
        initialCatalog: catalog!,
        store: store,
        audioService: audio,
      ),
    );
    await tester.pumpAndSettle();
    return (store: store, audio: audio);
  }

  testWidgets('Home renders Netflix hero banner, My List toggle, and horizontal rails',
      (tester) async {
    await pumpApp(tester);

    expect(find.text('K-LINGO'), findsOneWidget);
    expect(find.text('오늘의 추천 코스'), findsOneWidget);
    expect(find.byKey(const Key('hero_start_button')), findsOneWidget);
    expect(find.text('이어 학습하기'), findsOneWidget);
    expect(find.text('수준별 코스 (12)'), findsOneWidget);

    // Toggle My List on hero banner
    await tester.tap(find.byKey(const Key('hero_mylist_button')));
    await tester.pumpAndSettle();
    expect(find.text('보관함에 담김'), findsOneWidget);

    // Scroll main vertical ListView down to verify lower rails
    final mainVerticalScroll = find.byWidgetPredicate(
      (w) => w is Scrollable && w.axisDirection == AxisDirection.down,
    ).first;
    await tester.scrollUntilVisible(
      find.text('영상 클래스 (3)'),
      300,
      scrollable: mainVerticalScroll,
    );
    expect(find.text('영상 클래스 (3)'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('한국어 통화 연습 (3)'),
      300,
      scrollable: mainVerticalScroll,
    );
    expect(find.text('한국어 통화 연습 (3)'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('한국어 참고 가이드 (11)'),
      300,
      scrollable: mainVerticalScroll,
    );
    expect(find.text('한국어 참고 가이드 (11)'), findsOneWidget);
  });

  testWidgets('5 bottom tabs navigate cleanly and language toggles Ko <-> En',
      (tester) async {
    await pumpApp(tester);

    // Tab 2: Courses
    await tester.tap(find.text('코스'));
    await tester.pumpAndSettle();
    expect(find.text('전체 · 12개 코스'), findsOneWidget);

    // Filter Beginner -> 4 courses
    await tester.tap(find.widgetWithText(ChoiceChip, '초급'));
    await tester.pumpAndSettle();
    expect(find.text('초급 · 4개 코스'), findsOneWidget);

    // Tab 3: Watch & Call
    await tester.tap(find.text('클래스·통화'));
    await tester.pumpAndSettle();
    expect(find.text('영상 클래스 (3)'), findsOneWidget);
    expect(find.text('통화 연습 (3)'), findsOneWidget);

    // Tab 4: Study Hub (Words / Correction / Guides)
    await tester.tap(find.text('단어·가이드'));
    await tester.pumpAndSettle();
    expect(find.text('오늘의 단어 5개'), findsOneWidget);

    final wordsScroll = find.byWidgetPredicate(
      (w) => w is Scrollable && w.axisDirection == AxisDirection.down,
    ).first;
    await tester.scrollUntilVisible(
      find.text('생활 한국어 단어장 (210개 · 42주제)'),
      300,
      scrollable: wordsScroll,
    );
    expect(find.text('생활 한국어 단어장 (210개 · 42주제)'), findsOneWidget);

    // Switch to Correction sub-tab and run rule correction
    await tester.tap(find.text('문장 교정'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).first, '객실를 예약하고싶어요.');
    await tester.tap(find.text('문장 교정받기'));
    await tester.pumpAndSettle();
    expect(find.text('객실을 예약하고 싶어요.'), findsOneWidget);

    // Tab 5: My Records
    await tester.tap(find.text('나의 기록'));
    await tester.pumpAndSettle();
    expect(find.text('나의 한국어 학습 공간'), findsOneWidget);

    // Toggle to English
    await tester.tap(find.byKey(const Key('language_toggle_button')));
    await tester.pumpAndSettle();
    expect(find.text('My Korean Study Space'), findsOneWidget);
    expect(find.text('Home'), findsOneWidget);
  });

  testWidgets('Course detail grades dictation offline and records attempt',
      (tester) async {
    final env = await pumpApp(tester);

    // Tap Hero Start Learning -> opens first course (basic-cafe)
    await tester.tap(find.byKey(const Key('hero_start_button')));
    await tester.pumpAndSettle();

    expect(find.text('1. 이 수업의 핵심 표현'), findsOneWidget);

    // Scroll to dictation section on the pushed CourseDetailScreen
    final detailScroll = find.byWidgetPredicate(
      (w) => w is Scrollable && w.axisDirection == AxisDirection.down,
    );
    await tester.scrollUntilVisible(
      find.text('채점하기'),
      250,
      scrollable: detailScroll.last,
    );
    await tester.ensureVisible(find.byType(TextField).first);
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).first, '물 한 잔 주세요');
    await tester.ensureVisible(find.text('채점하기').first);
    await tester.pumpAndSettle();
    await tester.tap(find.text('채점하기').first);
    await tester.pumpAndSettle();

    expect(find.textContaining('이번 점수 100점'), findsOneWidget);
    expect(env.store.attempts.length, 1);
    expect(env.store.attempts.first.score, 100);
  });
}
