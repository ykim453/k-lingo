import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';
import '../widgets/poster_card.dart';
import 'course_detail_screen.dart';
import 'guide_detail_screen.dart';
import 'phone_practice_screen.dart';
import 'video_lesson_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({
    super.key,
    required this.catalog,
    required this.store,
    required this.audioService,
    required this.onJumpTab,
  });

  final AppCatalog catalog;
  final StudyStore store;
  final AudioPlaybackService audioService;
  final ValueChanged<int> onJumpTab;

  Course _featuredCourse() {
    for (final recent in store.recentItems) {
      if (recent.kind == 'course') {
        final found = catalog.courses.where((c) => c.id == recent.id);
        if (found.isNotEmpty) return found.first;
      }
    }
    return catalog.courses.first;
  }

  void _openCourse(BuildContext context, Course course) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => CourseDetailScreen(
          course: course,
          catalog: catalog,
          store: store,
          audioService: audioService,
        ),
      ),
    );
  }

  void _openLesson(BuildContext context, VideoLesson lesson) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => VideoLessonScreen(
          lesson: lesson,
          store: store,
          audioService: audioService,
        ),
      ),
    );
  }

  void _openScenario(BuildContext context, CallScenario scenario) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => PhonePracticeScreen(
          scenario: scenario,
          store: store,
          audioService: audioService,
        ),
      ),
    );
  }

  void _openGuide(BuildContext context, String topicId) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => GuideDetailScreen(
          initialTopicId: topicId,
          catalog: catalog,
          store: store,
          audioService: audioService,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final featured = _featuredCourse();
    final inMyList = store.isCourseInMyList(featured.id);
    final featuredProgress = store.courseCompletionRatio(featured);

    return ListView(
      padding: const EdgeInsets.only(bottom: 28),
      children: [
        _buildHeroBanner(context, featured, inMyList, featuredProgress),
        // 1. Continue Learning Rail
        SectionRailHeader(
          title: store.t('이어 학습하기', 'Continue Learning'),
          subtitle: store.t(
            '최근 학습한 코스와 추천 첫걸음',
            'Pick up where you left off',
          ),
        ),
        SizedBox(
          height: 210,
          child: _buildContinueRail(context),
        ),
        // 2. Courses Rail (12)
        SectionRailHeader(
          title: store.t('수준별 코스 (12)', 'Courses by Level (12)'),
          subtitle: store.t(
            '초급 한 문장 · 중급 두 문장 · 고급 세 문장',
            'Beginner to Advanced · Dictation & Writing',
          ),
          actionLabel: store.t('전체 보기', 'See all'),
          onAction: () => onJumpTab(1),
        ),
        SizedBox(
          height: 224,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            itemCount: catalog.courses.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              final course = catalog.courses[index];
              final ratio = store.courseCompletionRatio(course);
              return NetflixPosterCard(
                badge: localizedLevel(course.level, store.isEnglish),
                badgeColor: levelBadgeColor(course.level),
                title: store.t(course.title, course.titleEnglish),
                subtitle: store.t(course.objective, course.objectiveEnglish),
                gradientColors: levelGradient(course.level),
                emblemText: '${index + 1}'.padLeft(2, '0'),
                footerTag: store.t(
                  '받아쓰기 ${course.items.length} · 작문 ${course.prompts.length}',
                  '${course.items.length} dictation · ${course.prompts.length} writing',
                ),
                progress: ratio > 0 ? ratio : null,
                onTap: () => _openCourse(context, course),
              );
            },
          ),
        ),
        // 3. Video Classes Rail (3)
        SectionRailHeader(
          title: store.t('영상 클래스 (3)', 'Video Classes (3)'),
          subtitle: store.t(
            '실전 자막 · 배속 · 구간 반복 · 퀴즈',
            'Subtitles, speed, loop & quiz',
          ),
          actionLabel: store.t('더 보기', 'More'),
          onAction: () => onJumpTab(2),
        ),
        SizedBox(
          height: 196,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            itemCount: catalog.lessons.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              final lesson = catalog.lessons[index];
              final done = store.lessonProgress[lesson.id];
              return NetflixPosterCard(
                width: 220,
                height: 196,
                badge: store.t(lesson.topic, lesson.topicEnglish),
                badgeColor: KLingoColors.accentRed,
                title: store.t(lesson.title, lesson.titleEnglish),
                subtitle: store.t(lesson.description, lesson.descriptionEnglish),
                gradientColors: const [Color(0xFF3E1824), Color(0xFF14151D)],
                emblemText: lesson.icon,
                footerTag: done != null
                    ? store.t('✓ 완료 · ${done.score}점', '✓ Done · ${done.score}/100')
                    : store.t('5문장 · 퀴즈 3문항', '5 lines · 3 quiz'),
                progress: done != null ? 1.0 : null,
                onTap: () => _openLesson(context, lesson),
              );
            },
          ),
        ),
        // 4. Phone Call Practice Rail (3)
        SectionRailHeader(
          title: store.t('한국어 통화 연습 (3)', 'Korean Call Practice (3)'),
          subtitle: store.t(
            '실제 음성 질문 듣고 답하며 교정하기',
            'Listen to phone prompts & practice replies',
          ),
          actionLabel: store.t('더 보기', 'More'),
          onAction: () => onJumpTab(2),
        ),
        SizedBox(
          height: 186,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            itemCount: catalog.scenarios.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              final sc = catalog.scenarios[index];
              return NetflixPosterCard(
                width: 220,
                height: 186,
                badge: store.t(sc.partner, sc.partnerEnglish),
                badgeColor: KLingoColors.accentGold,
                title: store.t(sc.title, sc.titleEnglish),
                subtitle: store.t(sc.brief, sc.briefEnglish),
                gradientColors: const [Color(0xFF23304A), Color(0xFF12151E)],
                emblemIcon: Icons.phone_in_talk_rounded,
                footerTag: store.t(
                  '대화 ${sc.turns.length}턴 · 음성 내장',
                  '${sc.turns.length} turns · Offline audio',
                ),
                onTap: () => _openScenario(context, sc),
              );
            },
          ),
        ),
        // 5. Korean Reference Guides Rail (11)
        SectionRailHeader(
          title: store.t('한국어 참고 가이드 (11)', 'Korean Guides (11)'),
          subtitle: store.t(
            '한글·발음 해부도·억양·어순·문법 20선',
            'Hangul, tongue diagrams, intonation & grammar',
          ),
          actionLabel: store.t('학습 허브', 'Study Hub'),
          onAction: () => onJumpTab(3),
        ),
        SizedBox(
          height: 184,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            scrollDirection: Axis.horizontal,
            itemCount: catalog.guideTopics.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (context, index) {
              final topic = catalog.guideTopics[index];
              return NetflixPosterCard(
                width: 184,
                height: 184,
                badge: store.t(topic.tag, topic.tagEnglish),
                badgeColor: KLingoColors.accentMint,
                title: store.t(topic.title, topic.titleEnglish),
                subtitle: store.t(topic.subtitle, topic.subtitleEnglish),
                gradientColors: const [Color(0xFF19352E), Color(0xFF11151C)],
                emblemIcon: Icons.menu_book_rounded,
                onTap: () => _openGuide(context, topic.id),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildHeroBanner(
    BuildContext context,
    Course featured,
    bool inMyList,
    double progress,
  ) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 8, 16, 4),
      constraints: const BoxConstraints(minHeight: 256),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(18),
        gradient: const LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: [
            Color(0xFF2B1320),
            Color(0xFF151926),
            Color(0xFF0E1016),
          ],
        ),
        border: Border.all(color: KLingoColors.surfaceBorder),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned(
            right: -18,
            top: -12,
            bottom: -12,
            child: Opacity(
              opacity: 0.28,
              child: SvgPicture.asset(
                'assets/images/design/korean-house.svg',
                width: 240,
                fit: BoxFit.contain,
              ),
            ),
          ),
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                  colors: [
                    KLingoColors.background.withValues(alpha: 0.92),
                    KLingoColors.background.withValues(alpha: 0.55),
                    Colors.transparent,
                  ],
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: KLingoColors.accentRed,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        store.recentItems.isEmpty
                            ? store.t('오늘의 추천 코스', 'TODAY’S PICK')
                            : store.t('이어 학습하기', 'CONTINUE LEARNING'),
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                          letterSpacing: 0.4,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      localizedLevel(featured.level, store.isEnglish),
                      style: TextStyle(
                        color: levelBadgeColor(featured.level),
                        fontWeight: FontWeight.w700,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  store.t(featured.title, featured.titleEnglish),
                  style: const TextStyle(
                    fontSize: 26,
                    fontWeight: FontWeight.w900,
                    color: KLingoColors.textPrimary,
                    height: 1.15,
                    letterSpacing: -0.5,
                  ),
                ),
                const SizedBox(height: 8),
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 440),
                  child: Text(
                    store.t(featured.objective, featured.objectiveEnglish),
                    style: const TextStyle(
                      fontSize: 14,
                      color: KLingoColors.textSecondary,
                      height: 1.4,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  store.t(
                    '핵심 표현 ${featured.notes.length}개 · 받아쓰기 ${featured.items.length}문항 · 작문 ${featured.prompts.length}문장',
                    '${featured.notes.length} notes · ${featured.items.length} dictation · ${featured.prompts.length} writing',
                  ),
                  style: const TextStyle(
                    fontSize: 12,
                    color: KLingoColors.accentGold,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                if (progress > 0) ...[
                  const SizedBox(height: 12),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 280),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: LinearProgressIndicator(
                        value: progress,
                        minHeight: 5,
                        backgroundColor: Colors.white24,
                        valueColor: const AlwaysStoppedAnimation<Color>(
                          KLingoColors.accentRed,
                        ),
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 18),
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  children: [
                    FilledButton.icon(
                      key: const Key('hero_start_button'),
                      onPressed: () => _openCourse(context, featured),
                      icon: const Icon(Icons.play_arrow_rounded, size: 22),
                      label: Text(store.t('학습 시작', 'Start Learning')),
                    ),
                    OutlinedButton.icon(
                      key: const Key('hero_mylist_button'),
                      onPressed: () => store.toggleMyListCourse(featured.id),
                      icon: Icon(
                        inMyList ? Icons.check_rounded : Icons.add_rounded,
                        size: 20,
                        color: inMyList
                            ? KLingoColors.accentMint
                            : KLingoColors.textPrimary,
                      ),
                      label: Text(
                        inMyList
                            ? store.t('보관함에 담김', 'In My List')
                            : store.t('보관함', 'My List'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildContinueRail(BuildContext context) {
    if (store.recentItems.isEmpty) {
      final starters = [
        catalog.courses.first,
        if (catalog.courses.length > 4) catalog.courses[4],
        if (catalog.courses.length > 8) catalog.courses[8],
      ];
      return ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        scrollDirection: Axis.horizontal,
        itemCount: starters.length + 1,
        separatorBuilder: (_, _) => const SizedBox(width: 12),
        itemBuilder: (context, index) {
          if (index == 0) {
            return NetflixPosterCard(
              width: 196,
              height: 210,
              badge: store.t('추천 입문', 'START HERE'),
              badgeColor: KLingoColors.accentGold,
              title: store.t('한글 첫걸음', 'Hangul Basics'),
              subtitle: store.t(
                '자음과 모음 소리를 누르며 시작해요',
                'Tap syllables to hear Hangul sounds',
              ),
              gradientColors: const [Color(0xFF1A3A3A), Color(0xFF10151D)],
              emblemText: '한',
              progress: 0.08,
              onTap: () => _openGuide(context, 'letters'),
            );
          }
          final course = starters[index - 1];
          return NetflixPosterCard(
            width: 196,
            height: 210,
            badge: localizedLevel(course.level, store.isEnglish),
            badgeColor: levelBadgeColor(course.level),
            title: store.t(course.title, course.titleEnglish),
            subtitle: store.t(course.objective, course.objectiveEnglish),
            gradientColors: levelGradient(course.level),
            progress: store.courseCompletionRatio(course),
            onTap: () => _openCourse(context, course),
          );
        },
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      scrollDirection: Axis.horizontal,
      itemCount: store.recentItems.length,
      separatorBuilder: (_, _) => const SizedBox(width: 12),
      itemBuilder: (context, index) {
        final item = store.recentItems[index];
        if (item.kind == 'course') {
          final match = catalog.courses.where((c) => c.id == item.id);
          if (match.isNotEmpty) {
            final c = match.first;
            return NetflixPosterCard(
              width: 196,
              height: 210,
              badge: localizedLevel(c.level, store.isEnglish),
              badgeColor: levelBadgeColor(c.level),
              title: store.t(c.title, c.titleEnglish),
              subtitle: store.t(c.objective, c.objectiveEnglish),
              gradientColors: levelGradient(c.level),
              progress: store.courseCompletionRatio(c).clamp(0.1, 1.0),
              onTap: () => _openCourse(context, c),
            );
          }
        }
        if (item.kind == 'lesson') {
          final lid = int.tryParse(item.id);
          final match = catalog.lessons.where((l) => l.id == lid);
          if (match.isNotEmpty) {
            final l = match.first;
            return NetflixPosterCard(
              width: 196,
              height: 210,
              badge: store.t('영상 클래스', 'Video Class'),
              badgeColor: KLingoColors.accentRed,
              title: store.t(l.title, l.titleEnglish),
              subtitle: store.t(l.description, l.descriptionEnglish),
              gradientColors: const [Color(0xFF3E1824), Color(0xFF14151D)],
              emblemText: l.icon,
              progress: item.progress,
              onTap: () => _openLesson(context, l),
            );
          }
        }
        if (item.kind == 'scenario') {
          final match = catalog.scenarios.where((s) => s.id == item.id);
          if (match.isNotEmpty) {
            final s = match.first;
            return NetflixPosterCard(
              width: 196,
              height: 210,
              badge: store.t('통화 연습', 'Call Practice'),
              badgeColor: KLingoColors.accentGold,
              title: store.t(s.title, s.titleEnglish),
              subtitle: store.t(s.brief, s.briefEnglish),
              gradientColors: const [Color(0xFF23304A), Color(0xFF12151E)],
              emblemIcon: Icons.phone_in_talk_rounded,
              progress: item.progress,
              onTap: () => _openScenario(context, s),
            );
          }
        }
        final topicMatch = catalog.guideTopics.where((g) => g.id == item.id);
        final topic =
            topicMatch.isNotEmpty ? topicMatch.first : catalog.guideTopics.first;
        return NetflixPosterCard(
          width: 196,
          height: 210,
          badge: store.t(topic.tag, topic.tagEnglish),
          badgeColor: KLingoColors.accentMint,
          title: store.t(topic.title, topic.titleEnglish),
          subtitle: store.t(topic.subtitle, topic.subtitleEnglish),
          gradientColors: const [Color(0xFF19352E), Color(0xFF11151C)],
          progress: item.progress,
          onTap: () => _openGuide(context, topic.id),
        );
      },
    );
  }
}
