import 'package:flutter/material.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/daily_word_picker.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';
import '../widgets/poster_card.dart';
import 'guide_detail_screen.dart';

class StudyHubScreen extends StatefulWidget {
  const StudyHubScreen({
    super.key,
    required this.catalog,
    required this.store,
    required this.audioService,
  });

  final AppCatalog catalog;
  final StudyStore store;
  final AudioPlaybackService audioService;

  @override
  State<StudyHubScreen> createState() => _StudyHubScreenState();
}

class _StudyHubScreenState extends State<StudyHubScreen> {
  int _section = 0; // 0: Daily & 210 Words, 1: Correction, 2: 11 Guides
  String _searchQuery = '';
  String _selectedTheme = '';
  final Set<String> _revealedWords = {};

  Future<void> _pickReminderTime() async {
    final parts = widget.store.reminderTime.split(':');
    final initial = TimeOfDay(
      hour: int.tryParse(parts.first) ?? 20,
      minute: parts.length > 1 ? (int.tryParse(parts[1]) ?? 0) : 0,
    );
    final picked = await showTimePicker(context: context, initialTime: initial);
    if (picked != null) {
      final hh = picked.hour.toString().padLeft(2, '0');
      final mm = picked.minute.toString().padLeft(2, '0');
      await widget.store.saveReminder(enabled: true, time: '$hh:$mm');
    }
  }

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
                label: Text(store.t('단어장 (210)', 'Words (210)')),
              ),
              ButtonSegment<int>(
                value: 1,
                label: Text(store.t('문장 교정', 'Correct')),
              ),
              ButtonSegment<int>(
                value: 2,
                label: Text(store.t('가이드 (11)', 'Guides (11)')),
              ),
            ],
            selected: {_section},
            onSelectionChanged: (s) => setState(() => _section = s.first),
          ),
        ),
        Expanded(
          child: switch (_section) {
            0 => _buildWordsView(store),
            1 => _buildCorrectionView(store),
            _ => _buildGuidesView(store),
          },
        ),
      ],
    );
  }

  Widget _buildWordsView(StudyStore store) {
    final deck = widget.catalog.dailyWordDeck;
    final todayKey = DailyWordPicker.dateKey();
    final todayWords = DailyWordPicker.forDay(deck, todayKey);
    final learnedToday = store.learnedWordsForDay(todayKey);
    final learnedCount =
        todayWords.where((w) => learnedToday.contains(w.word)).length;

    final query = _searchQuery.trim().toLowerCase();
    final filteredWords = deck.words.where((w) {
      if (_selectedTheme.isNotEmpty && w.theme != _selectedTheme) return false;
      if (query.isEmpty) return true;
      return w.word.toLowerCase().contains(query) ||
          w.meaning.toLowerCase().contains(query) ||
          w.example.toLowerCase().contains(query) ||
          w.exampleEnglish.toLowerCase().contains(query);
    }).toList();

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      children: [
        // Today's 5 words header
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    store.t('오늘의 단어 5개', 'Five Daily Words'),
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  Text(
                    '$todayKey · ${store.t('먼저 뜻을 떠올려 보세요.', 'Recall the meaning before revealing.')}',
                    style: const TextStyle(
                      fontSize: 12,
                      color: KLingoColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: KLingoColors.accentRed.withValues(alpha: 0.18),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: KLingoColors.accentRed.withValues(alpha: 0.5),
                ),
              ),
              child: Text(
                '$learnedCount / ${todayWords.length}',
                style: const TextStyle(
                  fontWeight: FontWeight.w800,
                  color: KLingoColors.accentCoral,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        for (final entry in todayWords)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                store.t(entry.theme, entry.themeEnglish),
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: KLingoColors.accentGold,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                entry.word,
                                style: const TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                            ],
                          ),
                        ),
                        FilledButton.tonalIcon(
                          onPressed: () =>
                              store.toggleDailyWord(todayKey, entry.word),
                          icon: Icon(
                            learnedToday.contains(entry.word)
                                ? Icons.check_circle_rounded
                                : Icons.check_circle_outline_rounded,
                            size: 18,
                            color: learnedToday.contains(entry.word)
                                ? KLingoColors.accentMint
                                : KLingoColors.textSecondary,
                          ),
                          label: Text(
                            learnedToday.contains(entry.word)
                                ? store.t('외웠어요', 'Learned')
                                : store.t('완료 체크', 'Mark'),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    TextButton(
                      style: TextButton.styleFrom(
                        padding: EdgeInsets.zero,
                        minimumSize: const Size(0, 30),
                      ),
                      onPressed: () {
                        setState(() {
                          if (_revealedWords.contains(entry.word)) {
                            _revealedWords.remove(entry.word);
                          } else {
                            _revealedWords.add(entry.word);
                          }
                        });
                      },
                      child: Text(
                        _revealedWords.contains(entry.word)
                            ? store.t('뜻과 예문 숨기기', 'Hide meaning & example')
                            : store.t('뜻과 예문 보기', 'Show meaning & example'),
                        style: const TextStyle(color: KLingoColors.accentGold),
                      ),
                    ),
                    if (_revealedWords.contains(entry.word)) ...[
                      Text(
                        entry.meaning,
                        style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          color: KLingoColors.accentMint,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(entry.example),
                      Text(
                        entry.exampleEnglish,
                        style: const TextStyle(
                          fontSize: 12,
                          color: KLingoColors.textMuted,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),

        // Daily Reminder Settings Card
        const SizedBox(height: 8),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                const Icon(
                  Icons.notifications_active_rounded,
                  color: KLingoColors.accentGold,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        store.t('매일 복습 알림 설정', 'Daily review reminder'),
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      Text(
                        store.reminderEnabled
                            ? store.t(
                                '매일 ${store.reminderTime} 복습 예약됨 (로컬 설정 저장)',
                                'Scheduled daily at ${store.reminderTime} (saved locally)',
                              )
                            : store.t(
                                '원하는 복습 시각을 저장해 둘 수 있어요.',
                                'Save your preferred daily study time.',
                              ),
                        style: const TextStyle(
                          fontSize: 12,
                          color: KLingoColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: _pickReminderTime,
                  child: Text(store.reminderTime),
                ),
                Switch(
                  value: store.reminderEnabled,
                  onChanged: (v) =>
                      store.saveReminder(enabled: v, time: store.reminderTime),
                ),
              ],
            ),
          ),
        ),

        // 210 Everyday Vocabulary Library
        const SizedBox(height: 22),
        Text(
          store.t(
            '생활 한국어 단어장 (${deck.words.length}개 · ${deck.themes.length}주제)',
            'Everyday Vocabulary (${deck.words.length} words · ${deck.themes.length} topics)',
          ),
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 10),
        TextField(
          key: const Key('word_search_field'),
          decoration: InputDecoration(
            prefixIcon: const Icon(Icons.search_rounded),
            hintText: store.t('단어·뜻·예문 검색 (예: 커피, water)', 'Search words or meanings'),
          ),
          onChanged: (v) => setState(() => _searchQuery = v),
        ),
        const SizedBox(height: 10),
        SizedBox(
          height: 40,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: deck.themes.length + 1,
            separatorBuilder: (_, _) => const SizedBox(width: 6),
            itemBuilder: (context, index) {
              if (index == 0) {
                return ChoiceChip(
                  label: Text(store.t('전체 주제', 'All topics')),
                  selected: _selectedTheme.isEmpty,
                  onSelected: (_) => setState(() => _selectedTheme = ''),
                );
              }
              final theme = deck.themes[index - 1];
              return ChoiceChip(
                label: Text(store.t(theme.ko, theme.en)),
                selected: _selectedTheme == theme.ko,
                onSelected: (_) => setState(() => _selectedTheme = theme.ko),
              );
            },
          ),
        ),
        const SizedBox(height: 8),
        Text(
          store.t(
            '검색 결과 ${filteredWords.length}개',
            '${filteredWords.length} matching words',
          ),
          style: const TextStyle(
            fontSize: 12,
            color: KLingoColors.accentGold,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 8),
        for (final w in filteredWords.take(50))
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          w.word,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            w.meaning,
                            style: const TextStyle(
                              color: KLingoColors.accentMint,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        Text(
                          store.t(w.theme, w.themeEnglish),
                          style: const TextStyle(
                            fontSize: 11,
                            color: KLingoColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(w.example, style: const TextStyle(fontSize: 13)),
                    Text(
                      w.exampleEnglish,
                      style: const TextStyle(
                        fontSize: 12,
                        color: KLingoColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        if (filteredWords.length > 50)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(
              store.t(
                '상위 50개 표시 중 · 검색어나 주제로 좁혀 보세요.',
                'Showing top 50 · filter by search or topic to view more.',
              ),
              style: const TextStyle(fontSize: 12, color: KLingoColors.textMuted),
              textAlign: TextAlign.center,
            ),
          ),
      ],
    );
  }

  Widget _buildCorrectionView(StudyStore store) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      children: [
        Text(
          store.t('내 문장 교정 (오프라인)', 'Korean Sentence Correction'),
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900),
        ),
        const SizedBox(height: 4),
        Text(
          store.t(
            '자주 틀리는 띄어쓰기·맞춤법과 받침별 조사(은/는, 이/가, 을/를)를 즉시 교정해요.',
            'Instantly check common spacing, spelling and particle rules offline.',
          ),
          style: const TextStyle(
            fontSize: 13,
            color: KLingoColors.textSecondary,
          ),
        ),
        const SizedBox(height: 14),
        SentenceCorrectionPanel(store: store),
      ],
    );
  }

  Widget _buildGuidesView(StudyStore store) {
    final topics = widget.catalog.guideTopics;
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      itemCount: topics.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (context, index) {
        final topic = topics[index];
        return Card(
          child: ListTile(
            contentPadding:
                const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            leading: Container(
              width: 44,
              height: 44,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: KLingoColors.accentRed.withValues(alpha: 0.16),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                '${index + 1}'.padLeft(2, '0'),
                style: const TextStyle(
                  fontWeight: FontWeight.w900,
                  color: KLingoColors.accentCoral,
                ),
              ),
            ),
            title: Text(
              store.t(topic.title, topic.titleEnglish),
              style: const TextStyle(fontWeight: FontWeight.w800),
            ),
            subtitle: Text(
              '${store.t(topic.tag, topic.tagEnglish)} · ${store.t(topic.subtitle, topic.subtitleEnglish)}',
              style: const TextStyle(
                fontSize: 12,
                color: KLingoColors.textSecondary,
              ),
            ),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => GuideDetailScreen(
                    initialTopicId: topic.id,
                    catalog: widget.catalog,
                    store: store,
                    audioService: widget.audioService,
                  ),
                ),
              );
            },
          ),
        );
      },
    );
  }
}
