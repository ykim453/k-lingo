import 'package:flutter/material.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';
import 'courses_screen.dart';
import 'home_screen.dart';
import 'my_screen.dart';
import 'study_hub_screen.dart';
import 'watch_call_screen.dart';

class AppShell extends StatefulWidget {
  const AppShell({
    super.key,
    required this.catalog,
    required this.store,
    required this.audioService,
  });

  final AppCatalog catalog;
  final StudyStore store;
  final AudioPlaybackService audioService;

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  int _tabIndex = 0;

  @override
  void dispose() {
    widget.audioService.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final store = widget.store;

    return AnimatedBuilder(
      animation: store,
      builder: (context, _) {
        final pages = [
          HomeScreen(
            catalog: widget.catalog,
            store: store,
            audioService: widget.audioService,
            onJumpTab: (i) => setState(() => _tabIndex = i),
          ),
          CoursesScreen(
            catalog: widget.catalog,
            store: store,
            audioService: widget.audioService,
          ),
          WatchCallScreen(
            catalog: widget.catalog,
            store: store,
            audioService: widget.audioService,
          ),
          StudyHubScreen(
            catalog: widget.catalog,
            store: store,
            audioService: widget.audioService,
          ),
          MyScreen(
            catalog: widget.catalog,
            store: store,
            audioService: widget.audioService,
          ),
        ];

        final tabTitles = [
          'K-LINGO',
          store.t('수준별 코스', 'Courses'),
          store.t('클래스 & 통화', 'Watch & Call'),
          store.t('단어 & 가이드', 'Study'),
          store.t('나의 기록', 'My Space'),
        ];

        return Scaffold(
          appBar: AppBar(
            title: _tabIndex == 0
                ? Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 7,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: KLingoColors.accentRed,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text(
                          'K',
                          style: TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w900,
                            fontSize: 16,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Text(
                        'K-LINGO',
                        style: TextStyle(
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1.2,
                        ),
                      ),
                    ],
                  )
                : Text(tabTitles[_tabIndex]),
            actions: [
              Padding(
                padding: const EdgeInsets.only(right: 12),
                child: OutlinedButton(
                  key: const Key('language_toggle_button'),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    minimumSize: const Size(0, 34),
                  ),
                  onPressed: store.toggleLanguage,
                  child: Text(
                    store.isEnglish ? '한국어' : 'EN',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
            ],
          ),
          body: IndexedStack(
            index: _tabIndex,
            children: pages,
          ),
          bottomNavigationBar: NavigationBar(
            selectedIndex: _tabIndex,
            onDestinationSelected: (i) {
              widget.audioService.stop();
              setState(() => _tabIndex = i);
            },
            destinations: [
              NavigationDestination(
                icon: const Icon(Icons.home_outlined),
                selectedIcon: const Icon(Icons.home_rounded),
                label: store.t('홈', 'Home'),
              ),
              NavigationDestination(
                icon: const Icon(Icons.school_outlined),
                selectedIcon: const Icon(Icons.school_rounded),
                label: store.t('코스', 'Courses'),
              ),
              NavigationDestination(
                icon: const Icon(Icons.play_circle_outline_rounded),
                selectedIcon: const Icon(Icons.play_circle_rounded),
                label: store.t('클래스·통화', 'Watch'),
              ),
              NavigationDestination(
                icon: const Icon(Icons.menu_book_outlined),
                selectedIcon: const Icon(Icons.menu_book_rounded),
                label: store.t('단어·가이드', 'Study'),
              ),
              NavigationDestination(
                icon: const Icon(Icons.person_outline_rounded),
                selectedIcon: const Icon(Icons.person_rounded),
                label: store.t('나의 기록', 'My'),
              ),
            ],
          ),
        );
      },
    );
  }
}
