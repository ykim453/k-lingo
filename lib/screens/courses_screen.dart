import 'package:flutter/material.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';
import '../widgets/poster_card.dart';
import 'course_detail_screen.dart';

class CoursesScreen extends StatefulWidget {
  const CoursesScreen({
    super.key,
    required this.catalog,
    required this.store,
    required this.audioService,
  });

  final AppCatalog catalog;
  final StudyStore store;
  final AudioPlaybackService audioService;

  @override
  State<CoursesScreen> createState() => _CoursesScreenState();
}

class _CoursesScreenState extends State<CoursesScreen> {
  static const List<String> _levels = ['전체', '초급', '중급', '고급'];
  String _selectedLevel = '전체';

  @override
  Widget build(BuildContext context) {
    final store = widget.store;
    final filtered = _selectedLevel == '전체'
        ? widget.catalog.courses
        : widget.catalog.courses
            .where((c) => c.level == _selectedLevel)
            .toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          child: Text(
            store.t(
              '핵심 표현을 익히고, 받아쓰기와 작문으로 완성해요.',
              'Learn key expressions, practice dictation and write sentences.',
            ),
            style: const TextStyle(
              color: KLingoColors.textSecondary,
              fontSize: 13,
            ),
          ),
        ),
        SizedBox(
          height: 52,
          child: ListView.separated(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            scrollDirection: Axis.horizontal,
            itemCount: _levels.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (context, index) {
              final level = _levels[index];
              final selected = _selectedLevel == level;
              return ChoiceChip(
                label: Text(localizedLevel(level, store.isEnglish)),
                selected: selected,
                onSelected: (_) => setState(() => _selectedLevel = level),
              );
            },
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: Text(
            store.t(
              '${localizedLevel(_selectedLevel, false)} · ${filtered.length}개 코스',
              '${localizedLevel(_selectedLevel, true)} · ${filtered.length} courses',
            ),
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: KLingoColors.accentGold,
            ),
          ),
        ),
        Expanded(
          child: LayoutBuilder(
            builder: (context, constraints) {
              final crossAxisCount = constraints.maxWidth >= 900
                  ? 4
                  : constraints.maxWidth >= 600
                      ? 3
                      : 2;
              return GridView.builder(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: crossAxisCount,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  childAspectRatio: 0.78,
                ),
                itemCount: filtered.length,
                itemBuilder: (context, index) {
                  final course = filtered[index];
                  final ratio = store.courseCompletionRatio(course);
                  final inList = store.isCourseInMyList(course.id);
                  return NetflixPosterCard(
                    width: double.infinity,
                    height: double.infinity,
                    badge:
                        '${localizedLevel(course.level, store.isEnglish)}${inList ? ' ★' : ''}',
                    badgeColor: levelBadgeColor(course.level),
                    title: store.t(course.title, course.titleEnglish),
                    subtitle:
                        store.t(course.objective, course.objectiveEnglish),
                    gradientColors: levelGradient(course.level),
                    emblemText: '${course.prompts.length}',
                    footerTag: store.t(
                      '받아쓰기 ${course.items.length} · 작문 ${course.prompts.length}',
                      '${course.items.length} dict · ${course.prompts.length} write',
                    ),
                    progress: ratio > 0 ? ratio : null,
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => CourseDetailScreen(
                            course: course,
                            catalog: widget.catalog,
                            store: store,
                            audioService: widget.audioService,
                          ),
                        ),
                      );
                    },
                  );
                },
              );
            },
          ),
        ),
      ],
    );
  }
}
