import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';

class VideoLessonScreen extends StatefulWidget {
  const VideoLessonScreen({
    super.key,
    required this.lesson,
    required this.store,
    required this.audioService,
  });

  final VideoLesson lesson;
  final StudyStore store;
  final AudioPlaybackService audioService;

  @override
  State<VideoLessonScreen> createState() => _VideoLessonScreenState();
}

class _VideoLessonScreenState extends State<VideoLessonScreen> {
  VideoPlayerController? _controller;
  bool _videoReady = false;
  bool _videoFailed = false;
  int _selectedSegment = 0;
  bool _repeatSegment = false;
  bool _showEnglish = true;
  double _speed = 1.0;

  // Quiz state
  bool _showQuiz = false;
  final Map<int, int> _selectedAnswers = {};
  int? _quizScore;

  @override
  void initState() {
    super.initState();
    widget.store.touchRecent('lesson', widget.lesson.id.toString(), 0.3);
    _initVideo();
  }

  Future<void> _initVideo() async {
    try {
      final controller = VideoPlayerController.asset(widget.lesson.videoAsset);
      _controller = controller;
      await controller.initialize();
      controller.addListener(_onVideoTick);
      await controller.setPlaybackSpeed(_speed);
      if (mounted) {
        setState(() => _videoReady = true);
      }
    } catch (_) {
      if (mounted) {
        setState(() => _videoFailed = true);
      }
    }
  }

  void _onVideoTick() {
    final c = _controller;
    if (c == null || !c.value.isInitialized || !mounted) return;
    final posSec = c.value.position.inMilliseconds / 1000.0;
    final currentSeg = widget.lesson.segments[_selectedSegment];
    if (_repeatSegment && posSec >= currentSeg.end) {
      c.seekTo(Duration(seconds: currentSeg.start));
      if (!c.value.isPlaying) c.play();
      return;
    }
    if (!_repeatSegment) {
      final idx = widget.lesson.segments
          .indexWhere((s) => posSec >= s.start && posSec < s.end);
      if (idx >= 0 && idx != _selectedSegment) {
        setState(() => _selectedSegment = idx);
      }
    }
  }

  Future<void> _playSegment(int index) async {
    setState(() => _selectedSegment = index);
    final seg = widget.lesson.segments[index];
    final c = _controller;
    if (c != null && _videoReady) {
      await c.seekTo(Duration(seconds: seg.start));
      await c.setPlaybackSpeed(_speed);
      await c.play();
      setState(() {});
    }
  }

  Future<void> _togglePlayPause() async {
    final c = _controller;
    if (c == null || !_videoReady) return;
    if (c.value.isPlaying) {
      await c.pause();
    } else {
      await c.setPlaybackSpeed(_speed);
      await c.play();
    }
    setState(() {});
  }

  Future<void> _changeSpeed(double value) async {
    setState(() => _speed = value);
    if (_controller != null && _videoReady) {
      await _controller!.setPlaybackSpeed(value);
    }
  }

  Future<void> _submitQuiz() async {
    final questions = widget.lesson.questions;
    if (_selectedAnswers.length < questions.length) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.store.t(
              '모든 문제의 보기를 선택해 주세요.',
              'Please select an answer for every question.',
            ),
          ),
        ),
      );
      return;
    }
    var correctCount = 0;
    for (var i = 0; i < questions.length; i++) {
      if (_selectedAnswers[i] == questions[i].answer) {
        correctCount++;
      }
    }
    final score = ((correctCount * 100) / questions.length).round();
    setState(() => _quizScore = score);
    await widget.store.recordLessonQuiz(widget.lesson.id, score);
  }

  @override
  void dispose() {
    _controller?.removeListener(_onVideoTick);
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final lesson = widget.lesson;
    final store = widget.store;
    final activeSeg = lesson.segments[_selectedSegment];

    return AnimatedBuilder(
      animation: store,
      builder: (context, _) {
        return Scaffold(
          appBar: AppBar(
            title: Text(store.t(lesson.title, lesson.titleEnglish)),
            actions: [
              TextButton.icon(
                onPressed: () => setState(() => _showQuiz = !_showQuiz),
                icon: Icon(
                  _showQuiz ? Icons.videocam_rounded : Icons.quiz_rounded,
                  color: KLingoColors.accentGold,
                ),
                label: Text(
                  _showQuiz
                      ? store.t('영상 보기', 'Video')
                      : store.t('퀴즈 풀기', 'Quiz'),
                  style: const TextStyle(color: KLingoColors.accentGold),
                ),
              ),
            ],
          ),
          body: _showQuiz
              ? _buildQuizView(lesson, store)
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
                  children: [
                    // Video Stage
                    ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: Container(
                        color: const Color(0xFF141722),
                        child: AspectRatio(
                          aspectRatio: 16 / 9,
                          child: _videoReady && _controller != null
                              ? Stack(
                                  alignment: Alignment.center,
                                  children: [
                                    VideoPlayer(_controller!),
                                    Positioned(
                                      bottom: 10,
                                      left: 12,
                                      right: 12,
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 12,
                                          vertical: 8,
                                        ),
                                        decoration: BoxDecoration(
                                          color: Colors.black
                                              .withValues(alpha: 0.72),
                                          borderRadius:
                                              BorderRadius.circular(10),
                                        ),
                                        child: Column(
                                          children: [
                                            Text(
                                              activeSeg.ko,
                                              textAlign: TextAlign.center,
                                              style: const TextStyle(
                                                fontSize: 16,
                                                fontWeight: FontWeight.w800,
                                                color: Colors.white,
                                              ),
                                            ),
                                            if (_showEnglish)
                                              Text(
                                                activeSeg.en,
                                                textAlign: TextAlign.center,
                                                style: const TextStyle(
                                                  fontSize: 12,
                                                  color:
                                                      KLingoColors.accentGold,
                                                ),
                                              ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ],
                                )
                              : _buildFallbackStage(lesson, activeSeg, store),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),

                    // Playback Controls
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        FilledButton.icon(
                          onPressed: _videoReady
                              ? _togglePlayPause
                              : () => _playSegment(_selectedSegment),
                          icon: Icon(
                            (_controller?.value.isPlaying ?? false)
                                ? Icons.pause_rounded
                                : Icons.play_arrow_rounded,
                          ),
                          label: Text(
                            (_controller?.value.isPlaying ?? false)
                                ? store.t('일시정지', 'Pause')
                                : store.t('재생', 'Play'),
                          ),
                        ),
                        FilterChip(
                          selected: _repeatSegment,
                          avatar: const Icon(Icons.repeat_rounded, size: 16),
                          label: Text(
                            _repeatSegment
                                ? store.t('구간 반복 켬', 'Repeat On')
                                : store.t('구간 반복', 'Repeat'),
                          ),
                          onSelected: (v) =>
                              setState(() => _repeatSegment = v),
                        ),
                        FilterChip(
                          selected: _showEnglish,
                          label: Text(
                            _showEnglish
                                ? store.t('영어 자막 켬', 'EN Captions On')
                                : store.t('영어 자막 끔', 'EN Captions Off'),
                          ),
                          onSelected: (v) => setState(() => _showEnglish = v),
                        ),
                        DropdownButton<double>(
                          value: _speed,
                          dropdownColor: KLingoColors.surfaceElevated,
                          underline: const SizedBox.shrink(),
                          items: const [0.75, 1.0, 1.25]
                              .map(
                                (s) => DropdownMenuItem<double>(
                                  value: s,
                                  child: Text('${s}x'),
                                ),
                              )
                              .toList(),
                          onChanged: (v) {
                            if (v != null) _changeSpeed(v);
                          },
                        ),
                      ],
                    ),

                    // Expression Note
                    const SizedBox(height: 12),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              store.t('표현 노트', 'Expression Note'),
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: KLingoColors.accentGold,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              store.t(activeSeg.note, activeSeg.noteEnglish),
                              style: const TextStyle(
                                fontSize: 14,
                                color: KLingoColors.textPrimary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                    // 5 Segments List
                    const SizedBox(height: 18),
                    Text(
                      store.t('문장으로 배우기 (5문장)', 'Practice Sentences (5)'),
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 10),
                    for (var i = 0; i < lesson.segments.length; i++)
                      _buildSegmentTile(lesson.segments[i], i, store),

                    const SizedBox(height: 16),
                    FilledButton.icon(
                      onPressed: () => setState(() => _showQuiz = true),
                      icon: const Icon(Icons.quiz_rounded),
                      label: Text(
                        store.t(
                          '3문항 퀴즈 풀기 →',
                          'Take 3-Question Quiz →',
                        ),
                      ),
                    ),
                  ],
                ),
        );
      },
    );
  }

  Widget _buildFallbackStage(
    VideoLesson lesson,
    LessonSegment activeSeg,
    StudyStore store,
  ) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF3A1826), Color(0xFF151822)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(lesson.icon, style: const TextStyle(fontSize: 36)),
          const SizedBox(height: 8),
          Text(
            activeSeg.ko,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w900,
              color: Colors.white,
            ),
          ),
          if (_showEnglish) ...[
            const SizedBox(height: 4),
            Text(
              activeSeg.en,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 14,
                color: KLingoColors.accentGold,
              ),
            ),
          ],
          const SizedBox(height: 8),
          Text(
            _videoFailed
                ? store.t(
                    '자막 학습 모드 (이 환경에서는 영상 재생 대신 문장 연습으로 진행해요)',
                    'Caption study mode (video playback unavailable here)',
                  )
                : store.t('영상을 불러오는 중…', 'Loading video…'),
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 11, color: KLingoColors.textMuted),
          ),
        ],
      ),
    );
  }

  Widget _buildSegmentTile(LessonSegment seg, int index, StudyStore store) {
    final selected = index == _selectedSegment;
    final saved = store.isSegmentSaved(seg.id);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Card(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(
            color: selected ? KLingoColors.accentRed : KLingoColors.surfaceBorder,
            width: selected ? 1.5 : 1,
          ),
        ),
        child: ListTile(
          onTap: () => _playSegment(index),
          leading: CircleAvatar(
            backgroundColor: selected
                ? KLingoColors.accentRed
                : KLingoColors.surfaceElevated,
            foregroundColor: Colors.white,
            radius: 16,
            child: Text(
              '0:${seg.start.toString().padLeft(2, '0')}',
              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700),
            ),
          ),
          title: Text(
            seg.ko,
            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
          ),
          subtitle: _showEnglish
              ? Text(
                  seg.en,
                  style: const TextStyle(
                    color: KLingoColors.textSecondary,
                    fontSize: 12,
                  ),
                )
              : null,
          trailing: IconButton(
            tooltip: saved
                ? store.t('표현장 삭제', 'Remove phrase')
                : store.t('표현장 저장', 'Save phrase'),
            icon: Icon(
              saved ? Icons.favorite_rounded : Icons.favorite_border_rounded,
              color: saved ? KLingoColors.accentRed : KLingoColors.textMuted,
            ),
            onPressed: () => store.toggleSavedSegment(seg.id),
          ),
        ),
      ),
    );
  }

  Widget _buildQuizView(VideoLesson lesson, StudyStore store) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
      children: [
        Text(
          store.t('배운 표현을 확인해 볼까요?', 'Check what you learned'),
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900),
        ),
        const SizedBox(height: 4),
        Text(
          store.t(
            '${lesson.title} · ${lesson.questions.length}문제',
            '${lesson.titleEnglish} · ${lesson.questions.length} questions',
          ),
          style: const TextStyle(color: KLingoColors.textSecondary),
        ),
        const SizedBox(height: 16),
        for (var i = 0; i < lesson.questions.length; i++)
          _buildQuestionCard(lesson.questions[i], i, store),
        const SizedBox(height: 12),
        FilledButton(
          onPressed: _submitQuiz,
          child: Text(
            _quizScore == null
                ? store.t('정답 확인하기', 'Check answers')
                : store.t('다시 채점하기', 'Check again'),
          ),
        ),
        if (_quizScore != null) ...[
          const SizedBox(height: 16),
          Card(
            color: KLingoColors.surfaceElevated,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    store.t(
                      '$_quizScore점 · 학습 기록을 저장했어요!',
                      '$_quizScore / 100 · Progress saved!',
                    ),
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      color: KLingoColors.accentMint,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    store.t(
                      '틀린 표현은 영상 화면에서 다시 듣고 반복해 보세요.',
                      'Rewatch missed phrases in the video lesson.',
                    ),
                    style: const TextStyle(color: KLingoColors.textSecondary),
                  ),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildQuestionCard(LessonQuestion q, int index, StudyStore store) {
    final chosen = _selectedAnswers[index];
    final graded = _quizScore != null;
    final isCorrect = chosen == q.answer;

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${index + 1}. ${store.t(q.text, q.textEnglish)}',
                style: const TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 15,
                ),
              ),
              const SizedBox(height: 8),
              for (var c = 0; c < q.choices.length; c++)
                ListTile(
                  dense: true,
                  contentPadding: EdgeInsets.zero,
                  leading: Icon(
                    chosen == c
                        ? Icons.radio_button_checked_rounded
                        : Icons.radio_button_off_rounded,
                    color: chosen == c
                        ? KLingoColors.accentRed
                        : KLingoColors.textMuted,
                  ),
                  title: Text(
                    store.isEnglish && q.choicesEnglish != null
                        ? '${q.choices[c]} (${q.choicesEnglish![c]})'
                        : q.choices[c],
                  ),
                  onTap: () => setState(() => _selectedAnswers[index] = c),
                ),
              if (graded) ...[
                const SizedBox(height: 8),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: (isCorrect
                            ? KLingoColors.accentMint
                            : KLingoColors.accentCoral)
                        .withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    '${isCorrect ? store.t('✓ 정답이에요! ', '✓ Correct! ') : store.t('정답: ${q.choices[q.answer]} · ', 'Answer: ${q.choices[q.answer]} · ')}${store.t(q.explanation, q.explanationEnglish)}',
                    style: TextStyle(
                      fontSize: 13,
                      color: isCorrect
                          ? KLingoColors.accentMint
                          : KLingoColors.accentCoral,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
