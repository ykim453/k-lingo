import 'package:flutter/material.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';
import '../widgets/poster_card.dart';
import 'phone_practice_screen.dart';
import 'video_lesson_screen.dart';

class WatchCallScreen extends StatefulWidget {
  const WatchCallScreen({
    super.key,
    required this.catalog,
    required this.store,
    required this.audioService,
  });

  final AppCatalog catalog;
  final StudyStore store;
  final AudioPlaybackService audioService;

  @override
  State<WatchCallScreen> createState() => _WatchCallScreenState();
}

class _WatchCallScreenState extends State<WatchCallScreen> {
  int _segment = 0; // 0: Video Classes, 1: Call Practice

  @override
  Widget build(BuildContext context) {
    final store = widget.store;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: SegmentedButton<int>(
            segments: [
              ButtonSegment<int>(
                value: 0,
                icon: const Icon(Icons.play_circle_outline_rounded),
                label: Text(store.t('영상 클래스 (3)', 'Video Classes (3)')),
              ),
              ButtonSegment<int>(
                value: 1,
                icon: const Icon(Icons.phone_in_talk_rounded),
                label: Text(store.t('통화 연습 (3)', 'Call Practice (3)')),
              ),
            ],
            selected: {_segment},
            onSelectionChanged: (s) => setState(() => _segment = s.first),
          ),
        ),
        Expanded(
          child: _segment == 0
              ? _buildVideoList(context)
              : _buildCallList(context),
        ),
      ],
    );
  }

  Widget _buildVideoList(BuildContext context) {
    final store = widget.store;
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      itemCount: widget.catalog.lessons.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final lesson = widget.catalog.lessons[index];
        final done = store.lessonProgress[lesson.id];
        return NetflixPosterCard(
          width: double.infinity,
          height: 176,
          badge: store.t('초급 A1 · ${lesson.topic}', 'Beginner · ${lesson.topicEnglish}'),
          badgeColor: KLingoColors.accentRed,
          title: store.t(lesson.title, lesson.titleEnglish),
          subtitle: store.t(lesson.description, lesson.descriptionEnglish),
          gradientColors: const [Color(0xFF421826), Color(0xFF151721)],
          emblemText: lesson.icon,
          footerTag: done != null
              ? store.t('✓ 학습 완료 · ${done.score}점', '✓ Completed · ${done.score}/100')
              : store.t('MP4 영상 · 5문장 자막 · 3문항 퀴즈', 'MP4 video · 5 lines · 3 quiz'),
          progress: done != null ? 1.0 : null,
          onTap: () {
            Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => VideoLessonScreen(
                  lesson: lesson,
                  store: store,
                  audioService: widget.audioService,
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _buildCallList(BuildContext context) {
    final store = widget.store;
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      itemCount: widget.catalog.scenarios.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final sc = widget.catalog.scenarios[index];
        return NetflixPosterCard(
          width: double.infinity,
          height: 172,
          badge: store.t(sc.partner, sc.partnerEnglish),
          badgeColor: KLingoColors.accentGold,
          title: store.t(sc.title, sc.titleEnglish),
          subtitle: store.t(sc.brief, sc.briefEnglish),
          gradientColors: const [Color(0xFF20304B), Color(0xFF131620)],
          emblemIcon: Icons.phone_in_talk_rounded,
          footerTag: store.t(
            '질문 ${sc.turns.length}개 · 질문/예시 WAV 내장 · 문장 교정 포함',
            '${sc.turns.length} turns · Bundled WAV · Sentence correction',
          ),
          onTap: () {
            Navigator.of(context).push(
              MaterialPageRoute(
                builder: (_) => PhonePracticeScreen(
                  scenario: sc,
                  store: store,
                  audioService: widget.audioService,
                ),
              ),
            );
          },
        );
      },
    );
  }
}
