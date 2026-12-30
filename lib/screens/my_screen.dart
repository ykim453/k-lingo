import 'package:flutter/material.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';
import 'course_detail_screen.dart';
import 'video_lesson_screen.dart';

class MyScreen extends StatelessWidget {
  const MyScreen({
    super.key,
    required this.catalog,
    required this.store,
    required this.audioService,
  });

  final AppCatalog catalog;
  final StudyStore store;
  final AudioPlaybackService audioService;

  Future<void> _confirmReset(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: KLingoColors.surface,
        title: Text(store.t('학습 기록을 초기화할까요?', 'Reset all study progress?')),
        content: Text(
          store.t(
            '저장한 표현장, 받아쓰기/작문 기록, 퀴즈 점수, 단어 암기 기록이 이 기기에서 삭제됩니다.',
            'Saved phrases, dictation/writing history, quiz scores and daily word checks on this device will be cleared.',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(store.t('취소', 'Cancel')),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(store.t('초기화', 'Reset')),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      await store.resetAllProgress();
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              store.t('학습 기록을 초기화했어요.', 'Study progress reset.'),
            ),
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final completedCourses = store.completedCourseCount(catalog.courses);
    final dictAvg = store.averageDictationScore;
    final quizAvg = store.averageQuizScore;
    final learnedWords = store.totalLearnedWordChecks;

    final savedPairs = <(VideoLesson, LessonSegment)>[];
    for (final lesson in catalog.lessons) {
      for (final seg in lesson.segments) {
        if (store.isSegmentSaved(seg.id)) {
          savedPairs.add((lesson, seg));
        }
      }
    }

    final myListCourses = catalog.courses
        .where((c) => store.isCourseInMyList(c.id))
        .toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
      children: [
        // Offline badge & Language Toggle
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                const CircleAvatar(
                  backgroundColor: KLingoColors.accentRed,
                  foregroundColor: Colors.white,
                  child: Text('ㅎ', style: TextStyle(fontWeight: FontWeight.w900)),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        store.t('나의 한국어 학습 공간', 'My Korean Study Space'),
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        store.t(
                          '오프라인 단독 모드 · 모든 기록은 이 기기에 자동 저장돼요',
                          'Offline standalone mode · Progress saved locally on this device',
                        ),
                        style: const TextStyle(
                          fontSize: 12,
                          color: KLingoColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),

        // 4 Summary Stat Cards
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 1.9,
          children: [
            _statCard(
              store.t('완료 코스', 'Courses Done'),
              '$completedCourses / ${catalog.courses.length}',
              KLingoColors.accentRed,
            ),
            _statCard(
              store.t('받아쓰기 평균', 'Dictation Avg'),
              dictAvg == null ? '—' : '$dictAvg${store.t('점', ' pt')}',
              KLingoColors.accentGold,
            ),
            _statCard(
              store.t('영상 퀴즈 평균', 'Quiz Avg'),
              quizAvg == null ? '—' : '$quizAvg${store.t('점', ' pt')}',
              KLingoColors.accentMint,
            ),
            _statCard(
              store.t('암기 단어', 'Words Learned'),
              '$learnedWords / ${catalog.dailyWordDeck.words.length}',
              KLingoColors.accentBlue,
            ),
          ],
        ),

        // My List Courses
        if (myListCourses.isNotEmpty) ...[
          const SizedBox(height: 22),
          Text(
            store.t('보관함에 담은 코스', 'My List Courses'),
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          for (final c in myListCourses)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Card(
                child: ListTile(
                  title: Text(store.t(c.title, c.titleEnglish)),
                  subtitle: Text(store.t(c.objective, c.objectiveEnglish)),
                  trailing: IconButton(
                    icon: const Icon(Icons.bookmark_remove_rounded),
                    onPressed: () => store.toggleMyListCourse(c.id),
                  ),
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => CourseDetailScreen(
                          course: c,
                          catalog: catalog,
                          store: store,
                          audioService: audioService,
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),
        ],

        // Saved Phrases
        const SizedBox(height: 22),
        Text(
          store.t(
            '나의 표현장 (${savedPairs.length})',
            'Saved Phrases (${savedPairs.length})',
          ),
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        if (savedPairs.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Text(
                store.t(
                  '아직 저장한 표현이 없어요. 영상 클래스에서 ♡ 버튼을 눌러 저장해 보세요.',
                  'No saved phrases yet. Tap ♡ in any video class to bookmark phrases.',
                ),
                style: const TextStyle(color: KLingoColors.textSecondary),
              ),
            ),
          )
        else
          for (final (lesson, seg) in savedPairs)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Card(
                child: ListTile(
                  title: Text(
                    seg.ko,
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                  subtitle: Text(
                    '${seg.en} · ${store.t(lesson.title, lesson.titleEnglish)}',
                    style: const TextStyle(fontSize: 12),
                  ),
                  trailing: IconButton(
                    icon: const Icon(Icons.delete_outline_rounded),
                    onPressed: () => store.toggleSavedSegment(seg.id),
                  ),
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => VideoLessonScreen(
                          lesson: lesson,
                          store: store,
                          audioService: audioService,
                        ),
                      ),
                    );
                  },
                ),
              ),
            ),

        // Recent Practice History
        const SizedBox(height: 22),
        Text(
          store.t(
            '최근 제출 이력 (${store.attempts.length})',
            'Recent Submissions (${store.attempts.length})',
          ),
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        if (store.attempts.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Text(
                store.t(
                  '아직 받아쓰기나 작문 제출 기록이 없어요.',
                  'No dictation or writing submissions yet.',
                ),
                style: const TextStyle(color: KLingoColors.textSecondary),
              ),
            ),
          )
        else
          for (final a in store.attempts.take(20))
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Card(
                child: ListTile(
                  title: Text(
                    a.type == 'dictation'
                        ? store.t('받아쓰기 · ${a.score ?? 0}점',
                            'Dictation · ${a.score ?? 0}/100')
                        : store.t('문장 작문 교정', 'Writing Check'),
                    style: const TextStyle(fontWeight: FontWeight.w800),
                  ),
                  subtitle: Text(
                    '${a.lessonId}\n${a.feedbackSummary}',
                    style: const TextStyle(
                      fontSize: 12,
                      color: KLingoColors.textSecondary,
                    ),
                  ),
                  isThreeLine: true,
                ),
              ),
            ),

        // Settings & Reset
        const SizedBox(height: 22),
        Text(
          store.t('설정', 'Settings'),
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        Card(
          child: Column(
            children: [
              ListTile(
                leading: const Icon(Icons.language_rounded),
                title: Text(store.t('화면 언어', 'App Language')),
                subtitle: Text(store.isEnglish ? 'English' : '한국어'),
                trailing: SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'ko', label: Text('한국어')),
                    ButtonSegment(value: 'en', label: Text('EN')),
                  ],
                  selected: {store.language},
                  onSelectionChanged: (s) => store.setLanguage(s.first),
                ),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(
                  Icons.delete_forever_rounded,
                  color: KLingoColors.accentCoral,
                ),
                title: Text(
                  store.t('학습 기록 전체 초기화', 'Reset All Progress'),
                  style: const TextStyle(color: KLingoColors.accentCoral),
                ),
                onTap: () => _confirmReset(context),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _statCard(String label, String value, Color accent) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              label,
              style: const TextStyle(
                fontSize: 12,
                color: KLingoColors.textSecondary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                color: accent,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
