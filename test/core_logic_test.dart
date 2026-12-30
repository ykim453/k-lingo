import 'package:flutter_test/flutter_test.dart';
import 'package:k_lingo_flutter/models/study_models.dart';
import 'package:k_lingo_flutter/services/content_repository.dart';
import 'package:k_lingo_flutter/services/daily_word_picker.dart';
import 'package:k_lingo_flutter/services/dictation_grader.dart';
import 'package:k_lingo_flutter/services/korean_corrector.dart';
import 'package:k_lingo_flutter/services/study_store.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('DictationGrader', () {
    test('returns 100 and no differences for exact match ignoring punctuation', () {
      final res = DictationGrader.grade('  물 한 잔   주세요 ', '물 한 잔 주세요.');
      expect(res.score, 100);
      expect(res.differences, isEmpty);
      expect(res.reference, '물 한 잔 주세요.');
    });

    test('detects substitution, insertion, and deletion accurately', () {
      final sub = DictationGrader.grade('물 한 잔 주새요', '물 한 잔 주세요.');
      expect(sub.score, lessThan(100));
      expect(sub.differences.any((d) => d.kind == '교체'), isTrue);

      final ins = DictationGrader.grade('학교 가요', '학교에 가요.');
      expect(ins.differences.any((d) => d.kind == '추가' && d.expected == '에'), isTrue);

      final del = DictationGrader.grade('학교에에 가요', '학교에 가요.');
      expect(del.differences.any((d) => d.kind == '덜어 쓰기'), isTrue);
    });
  });

  group('KoreanCorrector', () {
    test('corrects spacing, spelling, and batchim particles', () {
      final res = KoreanCorrector.check('객실를 예약하고싶어요.');
      expect(res.hasChanges, isTrue);
      expect(res.corrected, '객실을 예약하고 싶어요.');
      expect(res.reasonsKo.length, 2);
      expect(res.reasonsEn.length, 2);

      final res2 = KoreanCorrector.check('내일 할께요. 몇일 되요?');
      expect(res2.corrected, '내일 할게요. 며칠 돼요?');
    });

    test('keeps already natural sentence unchanged', () {
      final res = KoreanCorrector.check('따뜻한 커피 한 잔 주세요.');
      expect(res.hasChanges, isFalse);
      expect(res.reasonsKo, isEmpty);
    });
  });

  group('ContentRepository & DailyWordPicker', () {
    test('loads all 5 bundled datasets with complete counts', () async {
      final catalog = await ContentRepository().loadCatalog();
      expect(catalog.courses.length, 12);
      expect(
        catalog.courses.fold<int>(0, (sum, c) => sum + c.notes.length),
        36,
      );
      expect(
        catalog.courses.fold<int>(0, (sum, c) => sum + c.items.length),
        36,
      );
      expect(
        catalog.courses.fold<int>(0, (sum, c) => sum + c.prompts.length),
        24,
      );
      expect(catalog.lessons.length, 3);
      expect(
        catalog.lessons.fold<int>(0, (sum, l) => sum + l.segments.length),
        15,
      );
      expect(
        catalog.lessons.fold<int>(0, (sum, l) => sum + l.questions.length),
        9,
      );
      expect(catalog.scenarios.length, 3);
      expect(
        catalog.scenarios.fold<int>(0, (sum, s) => sum + s.turns.length),
        9,
      );
      expect(catalog.dailyWordDeck.words.length, 210);
      expect(catalog.dailyWordDeck.themes.length, 42);
      expect(catalog.guideTopics.length, 11);
      expect((catalog.guidesRaw['grammar'] as List).length, 20);
    });

    test('picks deterministic 5 daily words across legacy and expanded dates', () async {
      final catalog = await ContentRepository().loadCatalog();
      final d1 = DailyWordPicker.forDay(catalog.dailyWordDeck, '2026-12-30');
      final d1Again = DailyWordPicker.forDay(catalog.dailyWordDeck, '2026-12-30');
      final d2 = DailyWordPicker.forDay(catalog.dailyWordDeck, '2026-12-31');
      final legacy = DailyWordPicker.forDay(catalog.dailyWordDeck, '2026-11-25');

      expect(d1.length, 5);
      expect(d1.map((w) => w.word).toList(), d1Again.map((w) => w.word).toList());
      expect(d1.first.word, isNot(d2.first.word));
      expect(legacy.length, 5);
      expect(legacy.every((w) => w.index < 70), isTrue);
    });
  });

  group('StudyStore persistence', () {
    test('persists and rehydrates progress, attempts, phrases, words, and language', () async {
      SharedPreferences.setMockInitialValues({});
      final prefs = await SharedPreferences.getInstance();
      final store = StudyStore(prefs);

      await store.setLanguage('en');
      await store.toggleSavedSegment(102);
      await store.toggleMyListCourse('basic-cafe');
      await store.recordLessonQuiz(1, 100);
      await store.toggleDailyWord('2026-12-30', '주문');
      await store.saveReminder(enabled: true, time: '09:30');
      await store.addAttempt(
        const PracticeAttempt(
          id: 'a1',
          lessonId: 'basic-cafe',
          taskId: 'cafe-1',
          type: 'dictation',
          answerSummary: '물 한 잔 주새요',
          feedbackSummary: '85점',
          createdAtIso: '2026-12-30T00:00:00Z',
          score: 85,
        ),
      );
      await store.addAttempt(
        const PracticeAttempt(
          id: 'a2',
          lessonId: 'basic-cafe',
          taskId: 'cafe-1',
          type: 'dictation',
          answerSummary: '물 한 잔 주세요.',
          feedbackSummary: '100점',
          createdAtIso: '2026-12-30T00:01:00Z',
          score: 100,
        ),
      );

      // Re-hydrate fresh store from same SharedPreferences
      final reloaded = StudyStore(prefs);
      expect(reloaded.isEnglish, isTrue);
      expect(reloaded.isSegmentSaved(102), isTrue);
      expect(reloaded.isCourseInMyList('basic-cafe'), isTrue);
      expect(reloaded.lessonProgress[1]?.score, 100);
      expect(reloaded.learnedWordsForDay('2026-12-30'), contains('주문'));
      expect(reloaded.reminderEnabled, isTrue);
      expect(reloaded.reminderTime, '09:30');
      expect(reloaded.firstDictationScore('basic-cafe', 'cafe-1'), 85);
      expect(reloaded.latestDictationScore('basic-cafe', 'cafe-1'), 100);
      expect(reloaded.averageDictationScore, 93);

      await reloaded.resetAllProgress();
      expect(reloaded.attempts, isEmpty);
      expect(reloaded.savedSegmentIds, isEmpty);
      expect(reloaded.lessonProgress, isEmpty);
    });
  });
}
