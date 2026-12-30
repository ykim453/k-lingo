import 'package:flutter/material.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/dictation_grader.dart';
import '../services/korean_corrector.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';
import '../widgets/poster_card.dart';
import 'guide_detail_screen.dart';

class CourseDetailScreen extends StatefulWidget {
  const CourseDetailScreen({
    super.key,
    required this.course,
    required this.catalog,
    required this.store,
    required this.audioService,
  });

  final Course course;
  final AppCatalog catalog;
  final StudyStore store;
  final AudioPlaybackService audioService;

  @override
  State<CourseDetailScreen> createState() => _CourseDetailScreenState();
}

class _CourseDetailScreenState extends State<CourseDetailScreen> {
  final Map<String, TextEditingController> _dictControllers = {};
  final Map<String, DictationGradeResult> _dictResults = {};
  final List<TextEditingController> _writeControllers = [];
  List<CorrectionResult>? _writeResults;
  String? _writeError;
  bool _showExamples = false;

  static const Map<String, String> _topicMap = {
    'letters': 'letters',
    'sounds': 'sounds',
    'particles': 'grammar',
    'songs': 'songs',
    'mouth': 'mouth',
    'past': 'grammar',
    'time': 'grammar',
    'loan': 'loan',
    'register': 'register',
    'topic': 'grammar',
    'until': 'grammar',
    'konglish': 'loan',
    'liaison': 'liaison',
    'pronouns': 'pronouns',
  };

  @override
  void initState() {
    super.initState();
    for (final item in widget.course.items) {
      _dictControllers[item.id] = TextEditingController();
    }
    for (var i = 0; i < widget.course.prompts.length; i++) {
      _writeControllers.add(TextEditingController());
    }
    widget.store.touchRecent(
      'course',
      widget.course.id,
      widget.store.courseCompletionRatio(widget.course).clamp(0.15, 1.0),
    );
  }

  @override
  void dispose() {
    widget.audioService.stop();
    for (final c in _dictControllers.values) {
      c.dispose();
    }
    for (final c in _writeControllers) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _playAudio(String assetPath) async {
    final ok = await widget.audioService.playAsset(assetPath);
    if (!ok && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.store.t(
              '오디오를 재생할 수 없어요. 기기 볼륨이나 브라우저 권한을 확인해 주세요.',
              'Could not play audio. Check volume or browser permissions.',
            ),
          ),
        ),
      );
    }
  }

  Future<void> _gradeDictation(DictationItem item) async {
    final text = _dictControllers[item.id]!.text.trim();
    if (DictationGrader.normalizeAnswer(text).isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.store.t(
              '듣고 쓴 문장을 입력해 주세요.',
              'Type what you heard in Korean.',
            ),
          ),
        ),
      );
      return;
    }

    final result = DictationGrader.grade(text, item.answer);
    setState(() => _dictResults[item.id] = result);

    final attempt = PracticeAttempt(
      id: '${DateTime.now().microsecondsSinceEpoch}-${item.id}',
      lessonId: widget.course.id,
      taskId: item.id,
      type: 'dictation',
      answerSummary: text,
      feedbackSummary:
          '${result.score}점 · 정답: ${result.reference}',
      createdAtIso: DateTime.now().toIso8601String(),
      score: result.score,
    );
    await widget.store.addAttempt(
      attempt,
      courseProgress: widget.store.courseCompletionRatio(widget.course),
    );
  }

  Future<void> _submitWriting() async {
    final texts = _writeControllers.map((c) => c.text.trim()).toList();
    if (texts.any((t) => t.isEmpty || !KoreanCorrector.containsKorean(t))) {
      setState(() {
        _writeError = widget.store.t(
          '각 칸에 한국어 문장을 입력해 주세요.',
          'Please enter a Korean sentence in every box.',
        );
      });
      return;
    }

    final results = texts.map(KoreanCorrector.check).toList();
    setState(() {
      _writeError = null;
      _writeResults = results;
    });

    final summary = results
        .asMap()
        .entries
        .map((e) =>
            '${e.key + 1}. ${e.value.original}${e.value.hasChanges ? ' → ${e.value.corrected}' : ''}')
        .join(' / ');

    await widget.store.addAttempt(
      PracticeAttempt(
        id: '${DateTime.now().microsecondsSinceEpoch}-writing',
        lessonId: widget.course.id,
        taskId: 'writing',
        type: 'writing',
        answerSummary: texts.join(' / '),
        feedbackSummary: summary,
        createdAtIso: DateTime.now().toIso8601String(),
      ),
      courseProgress: widget.store.courseCompletionRatio(widget.course),
    );
  }

  @override
  Widget build(BuildContext context) {
    final course = widget.course;
    final store = widget.store;

    return AnimatedBuilder(
      animation: store,
      builder: (context, _) {
        final inList = store.isCourseInMyList(course.id);
        final ratio = store.courseCompletionRatio(course);

        return Scaffold(
          appBar: AppBar(
            title: Text(store.t(course.title, course.titleEnglish)),
            actions: [
              IconButton(
                tooltip: store.t('보관함', 'My List'),
                icon: Icon(
                  inList ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
                  color: inList ? KLingoColors.accentGold : null,
                ),
                onPressed: () => store.toggleMyListCourse(course.id),
              ),
            ],
          ),
          body: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 36),
            children: [
              // Cinematic Course Header
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(16),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: levelGradient(course.level),
                  ),
                  border: Border.all(color: KLingoColors.surfaceBorder),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      localizedLevel(course.level, store.isEnglish),
                      style: TextStyle(
                        color: levelBadgeColor(course.level),
                        fontWeight: FontWeight.w800,
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      store.t(course.title, course.titleEnglish),
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      store.t(course.objective, course.objectiveEnglish),
                      style: const TextStyle(
                        color: KLingoColors.textSecondary,
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(4),
                            child: LinearProgressIndicator(
                              value: ratio,
                              minHeight: 6,
                              backgroundColor: Colors.white24,
                              valueColor: const AlwaysStoppedAnimation<Color>(
                                KLingoColors.accentRed,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Text(
                          '${(ratio * 100).round()}%',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: KLingoColors.accentGold,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              // Related guide chips
              if (course.topics.isNotEmpty) ...[
                const SizedBox(height: 16),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: course.topics
                      .map((t) => _topicMap[t])
                      .whereType<String>()
                      .toSet()
                      .map((guideId) {
                    final summary = widget.catalog.guideTopics
                        .firstWhere((g) => g.id == guideId);
                    return ActionChip(
                      avatar: const Icon(Icons.menu_book_rounded, size: 16),
                      label: Text(
                        store.t(summary.title, summary.titleEnglish),
                      ),
                      onPressed: () {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => GuideDetailScreen(
                              initialTopicId: guideId,
                              catalog: widget.catalog,
                              store: store,
                              audioService: widget.audioService,
                            ),
                          ),
                        );
                      },
                    );
                  }).toList(),
                ),
              ],

              // 1. Key Expressions
              const SizedBox(height: 22),
              _sectionTitle(
                store.t('1. 이 수업의 핵심 표현', '1. Key Expressions'),
                store.t(
                  '뜻과 예문을 먼저 살펴보고 소리 내어 읽어 보세요.',
                  'Read how each expression works, then say it aloud.',
                ),
              ),
              const SizedBox(height: 10),
              for (final note in course.notes)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            store.isEnglish
                                ? note.title.split(':').first
                                : note.title,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 15,
                              color: KLingoColors.accentGold,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            store.t(note.explanation, note.explanationEnglish),
                            style: const TextStyle(
                              fontSize: 13,
                              color: KLingoColors.textSecondary,
                              height: 1.4,
                            ),
                          ),
                          const SizedBox(height: 10),
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: KLingoColors.surfaceElevated,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  note.example,
                                  style: const TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  note.translation,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: KLingoColors.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

              // 2. Dictation
              const SizedBox(height: 16),
              _sectionTitle(
                store.t(
                  '2. 듣고 받아쓰기 (${course.items.length}문항)',
                  '2. Dictation (${course.items.length} prompts)',
                ),
                store.t(
                  '내장 WAV 음성을 듣고 입력하면 글자 단위 차이까지 채점해요.',
                  'Listen to bundled WAV audio and check character-level diffs.',
                ),
              ),
              const SizedBox(height: 10),
              for (var i = 0; i < course.items.length; i++)
                _buildDictationCard(course.items[i], i + 1),

              // 3. Writing
              const SizedBox(height: 16),
              _sectionTitle(
                store.t(
                  '3. 내 문장 ${course.prompts.length}개 만들기',
                  '3. Write ${course.prompts.length} Sentence(s)',
                ),
                store.t(
                  '작성 후 오프라인 규칙 교정으로 맞춤법과 조사를 확인해요.',
                  'Write your sentences and check spelling & particles offline.',
                ),
              ),
              const SizedBox(height: 10),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      for (var i = 0; i < course.prompts.length; i++) ...[
                        Text(
                          '${i + 1}. ${course.prompts[i]}',
                          style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 8),
                        TextField(
                          controller: _writeControllers[i],
                          maxLines: 2,
                          maxLength: 360,
                          decoration: InputDecoration(
                            hintText: store.t(
                              '한국어 문장을 입력하세요',
                              'Type a Korean sentence',
                            ),
                          ),
                        ),
                        const SizedBox(height: 10),
                      ],
                      TextButton.icon(
                        onPressed: () =>
                            setState(() => _showExamples = !_showExamples),
                        icon: Icon(
                          _showExamples
                              ? Icons.expand_less_rounded
                              : Icons.expand_more_rounded,
                        ),
                        label: Text(store.t('예시 문장 보기', 'Show example sentences')),
                      ),
                      if (_showExamples)
                        Container(
                          width: double.infinity,
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: KLingoColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              for (final ex in course.examples)
                                Padding(
                                  padding: const EdgeInsets.symmetric(vertical: 2),
                                  child: Text(
                                    '• $ex',
                                    style: const TextStyle(fontSize: 14),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      if (_writeError != null) ...[
                        Text(
                          _writeError!,
                          style: const TextStyle(color: KLingoColors.accentCoral),
                        ),
                        const SizedBox(height: 8),
                      ],
                      FilledButton.icon(
                        onPressed: _submitWriting,
                        icon: const Icon(Icons.auto_fix_high, size: 18),
                        label: Text(store.t('문장 교정받기', 'Check my sentences')),
                      ),
                      if (_writeResults != null) ...[
                        const SizedBox(height: 14),
                        for (var i = 0; i < _writeResults!.length; i++)
                          _buildWritingFeedbackBox(i + 1, _writeResults![i]),
                      ],
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildDictationCard(DictationItem item, int number) {
    final store = widget.store;
    final result = _dictResults[item.id];
    final firstScore = store.firstDictationScore(widget.course.id, item.id);

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text(
                    store.t('문장 $number', 'Sentence $number'),
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 15,
                    ),
                  ),
                  const Spacer(),
                  if (firstScore != null)
                    Text(
                      store.t('첫 시도 $firstScore점', 'First try: $firstScore'),
                      style: const TextStyle(
                        fontSize: 12,
                        color: KLingoColors.accentGold,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _dictControllers[item.id],
                maxLines: 2,
                decoration: InputDecoration(
                  hintText: store.t(
                    '들은 문장을 입력하세요',
                    'Type what you hear in Korean',
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  OutlinedButton.icon(
                    onPressed: () => _playAudio(item.audio),
                    icon: const Icon(Icons.volume_up_rounded, size: 18),
                    label: Text(store.t('문장 듣기', 'Listen')),
                  ),
                  FilledButton.icon(
                    onPressed: () => _gradeDictation(item),
                    icon: const Icon(Icons.check_rounded, size: 18),
                    label: Text(store.t('채점하기', 'Check')),
                  ),
                ],
              ),
              if (result != null) ...[
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: KLingoColors.surfaceElevated,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                      color: result.score >= 85
                          ? KLingoColors.accentMint
                          : KLingoColors.accentGold,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        store.t(
                          '이번 점수 ${result.score}점${firstScore != null ? ' · 처음 $firstScore점' : ''}',
                          'Score: ${result.score}/100${firstScore != null ? ' · First: $firstScore' : ''}',
                        ),
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          color: KLingoColors.accentMint,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${store.t('정답', 'Answer')}: ${result.reference}',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 6),
                      if (result.differences.isEmpty)
                        Text(
                          store.t(
                            '들리는 대로 정확하게 썼어요!',
                            'Exact match! Great job.',
                          ),
                          style: const TextStyle(
                            color: KLingoColors.accentMint,
                            fontSize: 13,
                          ),
                        )
                      else
                        Wrap(
                          spacing: 6,
                          runSpacing: 6,
                          children: result.differences.map((d) {
                            String show(String s) => s.isEmpty
                                ? '∅'
                                : s == ' '
                                    ? store.t('띄어쓰기', 'space')
                                    : s;
                            final color = d.kind == '교체'
                                ? KLingoColors.accentGold
                                : d.kind == '추가'
                                    ? KLingoColors.accentBlue
                                    : KLingoColors.accentCoral;
                            return Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: color.withValues(alpha: 0.16),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(
                                  color: color.withValues(alpha: 0.5),
                                ),
                              ),
                              child: Text(
                                '${d.kind}: ${show(d.entered)} → ${show(d.expected)}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: color,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            );
                          }).toList(),
                        ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildWritingFeedbackBox(int index, CorrectionResult res) {
    final store = widget.store;
    final reasons = store.isEnglish ? res.reasonsEn : res.reasonsKo;
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: KLingoColors.surfaceElevated,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: KLingoColors.surfaceBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            store.t('$index번 · 기본 교정', 'Sentence $index · Basic check'),
            style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: KLingoColors.accentGold,
            ),
          ),
          const SizedBox(height: 4),
          Text('${store.t('내 문장', 'Yours')}: ${res.original}'),
          if (res.hasChanges) ...[
            const SizedBox(height: 4),
            Text(
              '${store.t('교정문', 'Suggested')}: ${res.corrected}',
              style: const TextStyle(
                fontWeight: FontWeight.w800,
                color: KLingoColors.accentMint,
              ),
            ),
          ],
          const SizedBox(height: 4),
          Text(
            reasons.isEmpty
                ? store.t(
                    '검사한 범위에서 고칠 부분을 찾지 못했어요.',
                    'No corrections needed in this check.',
                  )
                : reasons.join(' '),
            style: const TextStyle(
              fontSize: 12,
              color: KLingoColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }

  Widget _sectionTitle(String title, String subtitle) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 2),
        Text(
          subtitle,
          style: const TextStyle(
            fontSize: 13,
            color: KLingoColors.textSecondary,
          ),
        ),
      ],
    );
  }
}
