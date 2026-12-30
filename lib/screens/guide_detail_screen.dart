import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';

class GuideDetailScreen extends StatefulWidget {
  const GuideDetailScreen({
    super.key,
    required this.initialTopicId,
    required this.catalog,
    required this.store,
    required this.audioService,
  });

  final String initialTopicId;
  final AppCatalog catalog;
  final StudyStore store;
  final AudioPlaybackService audioService;

  @override
  State<GuideDetailScreen> createState() => _GuideDetailScreenState();
}

class _GuideDetailScreenState extends State<GuideDetailScreen> {
  late String _topicId;
  final Map<String, int> _quizSelections = {};

  // Sub-selection state per topic
  String _selectedSyllable = '가';
  String _selectedPieces = 'ㄱ + ㅏ';
  String _selectedTip = '자음 오른쪽에 모음 ㅏ를 써요.';
  String _soundTarget = '달';
  String? _soundQuizMsg;
  int _liaisonIdx = 0;
  int _mouthIdx = 0;
  int _intonationIdx = 0;
  int _wordOrderIdx = 0;
  final List<int> _woPicked = [];
  String? _woFeedback;
  int _pronounIdx = 0;
  int _grammarIdx = 0;
  int _grammarTokenIdx = 0;
  final TextEditingController _registerInput = TextEditingController();
  String? _registerFeedback;

  @override
  void initState() {
    super.initState();
    _topicId = widget.initialTopicId;
    widget.store.touchRecent('guide', _topicId, 0.5);
  }

  @override
  void dispose() {
    widget.audioService.stop();
    _registerInput.dispose();
    super.dispose();
  }

  Future<void> _play(String path) async {
    await widget.audioService.playAsset(path);
  }

  @override
  Widget build(BuildContext context) {
    final store = widget.store;
    final topics = widget.catalog.guideTopics;
    final currentSummary = topics.firstWhere(
      (t) => t.id == _topicId,
      orElse: () => topics.first,
    );

    return Scaffold(
      appBar: AppBar(
        title: Text(store.t(currentSummary.title, currentSummary.titleEnglish)),
      ),
      body: Column(
        children: [
          // Horizontal topic switcher (11 topics)
          SizedBox(
            height: 50,
            child: ListView.separated(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              scrollDirection: Axis.horizontal,
              itemCount: topics.length,
              separatorBuilder: (_, _) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final t = topics[index];
                return ChoiceChip(
                  label: Text(store.t(t.title, t.titleEnglish)),
                  selected: t.id == _topicId,
                  onSelected: (_) {
                    widget.audioService.stop();
                    setState(() {
                      _topicId = t.id;
                      _woPicked.clear();
                      _woFeedback = null;
                    });
                    widget.store.touchRecent('guide', t.id, 0.6);
                  },
                );
              },
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
              children: _buildTopicBody(store),
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _buildTopicBody(StudyStore store) {
    final raw = widget.catalog.guidesRaw;
    switch (_topicId) {
      case 'letters':
        return _buildLetters(Map<String, dynamic>.from(raw['letters'] as Map), store);
      case 'sounds':
        return _buildSounds(Map<String, dynamic>.from(raw['sounds'] as Map), store);
      case 'liaison':
        return _buildLiaison(Map<String, dynamic>.from(raw['liaison'] as Map), store);
      case 'mouth':
        return _buildMouth(Map<String, dynamic>.from(raw['mouth'] as Map), store);
      case 'intonation':
        return _buildIntonation(
            Map<String, dynamic>.from(raw['intonation'] as Map), store);
      case 'word-order':
        return _buildWordOrder(
            Map<String, dynamic>.from(raw['wordOrder'] as Map), store);
      case 'pronouns':
        return _buildPronouns(
            Map<String, dynamic>.from(raw['pronouns'] as Map), store);
      case 'grammar':
        return _buildGrammar(List<dynamic>.from(raw['grammar'] as List), store);
      case 'register':
        return _buildRegister(
            Map<String, dynamic>.from(raw['register'] as Map), store);
      case 'loan':
        return _buildLoan(Map<String, dynamic>.from(raw['loan'] as Map), store);
      case 'songs':
        return _buildSongs(Map<String, dynamic>.from(raw['songs'] as Map), store);
      default:
        return [const SizedBox.shrink()];
    }
  }

  List<Widget> _buildLetters(Map<String, dynamic> data, StudyStore store) {
    final consonants = List<Map<String, dynamic>>.from(
        (data['consonants'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final vowels = List<Map<String, dynamic>>.from(
        (data['vowels'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final expansion = List<Map<String, dynamic>>.from(
        (data['expansion'] as List).map((e) => Map<String, dynamic>.from(e as Map)));

    return [
      Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Container(
                width: 68,
                height: 68,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: KLingoColors.accentRed.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(
                  _selectedSyllable,
                  style: const TextStyle(
                    fontSize: 36,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _selectedPieces,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: KLingoColors.accentGold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _selectedTip,
                      style: const TextStyle(
                        fontSize: 13,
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
      const SizedBox(height: 14),
      Text(
        store.t('기본 자음 (누르면 소리가 나요)', 'Basic Consonants (Tap to hear)'),
        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
      ),
      const SizedBox(height: 8),
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: consonants.map((c) {
          final syl = c['syllable'] as String;
          final jamo = c['jamo'] as String;
          final reading = c['reading'] as String;
          return ActionChip(
            backgroundColor: _selectedSyllable == syl
                ? KLingoColors.accentRed
                : KLingoColors.surfaceElevated,
            label: Text('$syl ($jamo · $reading)'),
            onPressed: () {
              setState(() {
                _selectedSyllable = syl;
                _selectedPieces = '$jamo + ㅏ';
                _selectedTip = store.t(
                  '자음 오른쪽에 모음 ㅏ를 써요.',
                  'The vowel ㅏ goes to the right of the consonant.',
                );
              });
              _play(c['audio'] as String);
            },
          );
        }).toList(),
      ),
      const SizedBox(height: 16),
      Text(
        store.t('기본 모음', 'Basic Vowels'),
        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
      ),
      const SizedBox(height: 8),
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: vowels.map((v) {
          final syl = v['syllable'] as String;
          final jamo = v['jamo'] as String;
          final reading = v['reading'] as String;
          final below = v['below'] as bool? ?? false;
          return ActionChip(
            backgroundColor: _selectedSyllable == syl
                ? KLingoColors.accentRed
                : KLingoColors.surfaceElevated,
            label: Text('$syl ($jamo · $reading)'),
            onPressed: () {
              setState(() {
                _selectedSyllable = syl;
                _selectedPieces = 'ㅇ + $jamo';
                _selectedTip = below
                    ? store.t(
                        '모음을 ㅇ 아래에 써요. 첫소리 ㅇ은 소리가 없어요.',
                        'This vowel goes below the silent initial ㅇ.',
                      )
                    : store.t(
                        '모음을 ㅇ 오른쪽에 써요. 첫소리 ㅇ은 소리가 없어요.',
                        'This vowel goes to the right of the silent initial ㅇ.',
                      );
              });
              _play(v['audio'] as String);
            },
          );
        }).toList(),
      ),
      const SizedBox(height: 16),
      for (final row in expansion)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Card(
            child: ListTile(
              title: Text(
                store.t(row['title'] as String, row['titleEnglish'] as String),
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
              subtitle: Text(
                store.t(row['ko'] as String, row['en'] as String),
                style: const TextStyle(color: KLingoColors.textSecondary),
              ),
            ),
          ),
        ),
      _buildCheckCard('letters', Map<String, dynamic>.from(data['check'] as Map), store),
    ];
  }

  List<Widget> _buildSounds(Map<String, dynamic> data, StudyStore store) {
    final groups = List<Map<String, dynamic>>.from(
        (data['groups'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final notes = List<Map<String, dynamic>>.from(
        (data['spellingNotes'] as List).map((e) => Map<String, dynamic>.from(e as Map)));

    return [
      for (final g in groups)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${store.t(g['name'] as String, g['nameEnglish'] as String)} · ${g['chars']}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: KLingoColors.accentGold,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${g['word']} (${g['meaning']})',
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          store.t(g['tip'] as String, g['tipEnglish'] as String),
                          style: const TextStyle(
                            fontSize: 13,
                            color: KLingoColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton.filledTonal(
                    onPressed: () => _play(g['audio'] as String),
                    icon: const Icon(Icons.volume_up_rounded),
                  ),
                ],
              ),
            ),
          ),
        ),
      // Listening Quiz: 달 / 딸 / 탈
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                store.t('어떤 단어가 들리나요?', 'Which word do you hear?'),
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                children: [
                  OutlinedButton.icon(
                    onPressed: () => _play('audio/hangul/$_soundTarget.wav'),
                    icon: const Icon(Icons.volume_up_rounded, size: 18),
                    label: Text(store.t('문제 듣기', 'Listen')),
                  ),
                  OutlinedButton(
                    onPressed: () {
                      const opts = ['달', '딸', '탈'];
                      setState(() {
                        _soundTarget = opts[Random().nextInt(opts.length)];
                        _soundQuizMsg = null;
                      });
                      _play('audio/hangul/$_soundTarget.wav');
                    },
                    child: Text(store.t('새 문제', 'New sound')),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                children: ['달', '딸', '탈'].map((w) {
                  return ChoiceChip(
                    label: Text(w),
                    selected: false,
                    onSelected: (_) {
                      setState(() {
                        _soundQuizMsg = w == _soundTarget
                            ? store.t('맞아요! 들은 단어는 ‘$w’예요.', 'Correct! You heard $w.')
                            : store.t('다시 들어 보세요. 첫 자음에 집중해 보세요.', 'Listen again and focus on the first consonant.');
                      });
                    },
                  );
                }).toList(),
              ),
              if (_soundQuizMsg != null) ...[
                const SizedBox(height: 8),
                Text(
                  _soundQuizMsg!,
                  style: const TextStyle(color: KLingoColors.accentMint),
                ),
              ],
            ],
          ),
        ),
      ),
      const SizedBox(height: 12),
      for (final n in notes)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Card(
            child: ListTile(
              title: Text(
                '${n['word']} [${n['reading']}]',
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              subtitle: Text(store.t(n['ko'] as String, n['en'] as String)),
              trailing: IconButton(
                icon: const Icon(Icons.volume_up_rounded),
                onPressed: () => _play(n['audio'] as String),
              ),
            ),
          ),
        ),
      _buildCheckCard('sounds', Map<String, dynamic>.from(data['check'] as Map), store),
    ];
  }

  List<Widget> _buildLiaison(Map<String, dynamic> data, StudyStore store) {
    final examples = List<Map<String, dynamic>>.from(
        (data['examples'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final item = examples[_liaisonIdx.clamp(0, examples.length - 1)];
    final listenQuiz = Map<String, dynamic>.from(data['listenQuiz'] as Map);

    return [
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: List.generate(examples.length, (i) {
          return ChoiceChip(
            label: Text(examples[i]['spelling'] as String),
            selected: i == _liaisonIdx,
            onSelected: (_) => setState(() => _liaisonIdx = i),
          );
        }),
      ),
      const SizedBox(height: 12),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text(
                    '${item['spelling']}  →  [${item['reading']}]',
                    style: const TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w900,
                      color: KLingoColors.accentGold,
                    ),
                  ),
                  const Spacer(),
                  IconButton.filledTonal(
                    onPressed: () => _play(item['audio'] as String),
                    icon: const Icon(Icons.volume_up_rounded),
                  ),
                ],
              ),
              Text(
                '${item['pieces']} · ${item['gloss']}',
                style: const TextStyle(color: KLingoColors.textMuted),
              ),
              const SizedBox(height: 8),
              Text(store.t(item['reason'] as String, item['reasonEnglish'] as String)),
              const SizedBox(height: 6),
              Text(
                store.t(item['tip'] as String, item['tipEnglish'] as String),
                style: const TextStyle(
                  fontSize: 13,
                  color: KLingoColors.textSecondary,
                ),
              ),
              const Divider(height: 22),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item['sentence'] as String,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          item['meaning'] as String,
                          style: const TextStyle(
                            fontSize: 12,
                            color: KLingoColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.volume_up_rounded),
                    onPressed: () => _play(item['sentenceAudio'] as String),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
      const SizedBox(height: 12),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                store.t('듣고 표기 고르기', 'Listen and choose the spelling'),
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              OutlinedButton.icon(
                onPressed: () => _play(listenQuiz['audio'] as String),
                icon: const Icon(Icons.volume_up_rounded, size: 18),
                label: Text(store.t('두 음절 듣기', 'Listen')),
              ),
              const SizedBox(height: 8),
              _buildCheckCard('liaison-listen', {
                'question': '들린 소리의 알맞은 표기는?',
                'questionEnglish': 'Choose the written spelling for what you heard:',
                'choices': listenQuiz['choices'],
                'choicesEnglish': listenQuiz['choices'],
                'answer': listenQuiz['answer'],
                'why': listenQuiz['why'],
                'whyEnglish': listenQuiz['whyEnglish'],
              }, store),
            ],
          ),
        ),
      ),
      _buildCheckCard('liaison', Map<String, dynamic>.from(data['check'] as Map), store),
    ];
  }

  List<Widget> _buildMouth(Map<String, dynamic> data, StudyStore store) {
    final places = List<Map<String, dynamic>>.from(
        (data['places'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final place = places[_mouthIdx.clamp(0, places.length - 1)];
    final words = List<Map<String, dynamic>>.from(
        (place['words'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final svgPath =
        store.isEnglish ? place['svgEn'] as String : place['svgKo'] as String;

    return [
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: List.generate(places.length, (i) {
          return ChoiceChip(
            label: Text(places[i]['chars'] as String),
            selected: i == _mouthIdx,
            onSelected: (_) => setState(() => _mouthIdx = i),
          );
        }),
      ),
      const SizedBox(height: 12),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: double.infinity,
                height: 220,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: SvgPicture.asset(svgPath, fit: BoxFit.contain),
              ),
              const SizedBox(height: 12),
              Text(
                '${place['chars']} · ${store.t(place['name'] as String, place['nameEnglish'] as String)}',
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: KLingoColors.accentGold,
                ),
              ),
              const SizedBox(height: 6),
              Text(store.t(place['tip'] as String, place['tipEnglish'] as String)),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                children: words
                    .map(
                      (w) => OutlinedButton.icon(
                        onPressed: () => _play(w['audio'] as String),
                        icon: const Icon(Icons.volume_up_rounded, size: 18),
                        label: Text(w['text'] as String),
                      ),
                    )
                    .toList(),
              ),
            ],
          ),
        ),
      ),
      const SizedBox(height: 10),
      _buildCheckCard('mouth', Map<String, dynamic>.from(data['check'] as Map), store),
    ];
  }

  List<Widget> _buildIntonation(Map<String, dynamic> data, StudyStore store) {
    final units = List<Map<String, dynamic>>.from(
        (data['units'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final unit = units[_intonationIdx.clamp(0, units.length - 1)];
    final examples = List<Map<String, dynamic>>.from(
        (unit['examples'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final quiz = Map<String, dynamic>.from(unit['quiz'] as Map);

    return [
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: List.generate(units.length, (i) {
          return ChoiceChip(
            label: Text(
              store.t(units[i]['title'] as String, units[i]['titleEnglish'] as String),
            ),
            selected: i == _intonationIdx,
            onSelected: (_) => setState(() => _intonationIdx = i),
          );
        }),
      ),
      const SizedBox(height: 10),
      Text(
        store.t(unit['intro'] as String, unit['introEnglish'] as String),
        style: const TextStyle(color: KLingoColors.textSecondary),
      ),
      const SizedBox(height: 10),
      for (final ex in examples)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    store.t(ex['cue'] as String, ex['cueEnglish'] as String),
                    style: const TextStyle(
                      color: KLingoColors.accentGold,
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    ex['text'] as String,
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  Text(
                    ex['translation'] as String,
                    style: const TextStyle(
                      fontSize: 12,
                      color: KLingoColors.textMuted,
                    ),
                  ),
                  const SizedBox(height: 10),
                  // Pitch contour bars
                  SizedBox(
                    height: 46,
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: List<num>.from(ex['shape'] as List)
                          .map(
                            (h) => Expanded(
                              child: Container(
                                margin: const EdgeInsets.symmetric(horizontal: 4),
                                height: (h.toDouble() / 100.0) * 44,
                                decoration: BoxDecoration(
                                  color: KLingoColors.accentRed,
                                  borderRadius: BorderRadius.circular(4),
                                ),
                              ),
                            ),
                          )
                          .toList(),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Text(store.t(ex['meaning'] as String, ex['meaningEnglish'] as String)),
                  const SizedBox(height: 8),
                  OutlinedButton.icon(
                    onPressed: () => _play(ex['audio'] as String),
                    icon: const Icon(Icons.volume_up_rounded, size: 18),
                    label: Text(store.t('예시 듣기', 'Listen')),
                  ),
                ],
              ),
            ),
          ),
        ),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              OutlinedButton.icon(
                onPressed: () => _play(quiz['audio'] as String),
                icon: const Icon(Icons.volume_up_rounded, size: 18),
                label: Text(store.t('퀴즈 음성 듣기', 'Listen to quiz audio')),
              ),
              const SizedBox(height: 8),
              _buildCheckCard('intonation-$_intonationIdx', {
                'question': quiz['question'],
                'questionEnglish': quiz['questionEnglish'],
                'choices': quiz['choices'],
                'choicesEnglish': quiz['choicesEnglish'],
                'answer': quiz['answer'],
                'why': quiz['reason'],
                'whyEnglish': quiz['reasonEnglish'],
              }, store),
            ],
          ),
        ),
      ),
    ];
  }

  List<Widget> _buildWordOrder(Map<String, dynamic> data, StudyStore store) {
    final units = List<Map<String, dynamic>>.from(
        (data['units'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final unit = units[_wordOrderIdx.clamp(0, units.length - 1)];
    final examples = List<Map<String, dynamic>>.from(
        (unit['examples'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final drill = Map<String, dynamic>.from(unit['drill'] as Map);

    return [
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: List.generate(units.length, (i) {
          return ChoiceChip(
            label: Text(
              '${i + 1}. ${store.t(units[i]['label'] as String, units[i]['labelEnglish'] as String)}',
            ),
            selected: i == _wordOrderIdx,
            onSelected: (_) => setState(() {
              _wordOrderIdx = i;
              _woPicked.clear();
              _woFeedback = null;
            }),
          );
        }),
      ),
      const SizedBox(height: 12),
      Text(
        store.t(unit['title'] as String, unit['titleEnglish'] as String),
        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
      ),
      const SizedBox(height: 10),
      for (final ex in examples)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _woChipsRow('EN', List<dynamic>.from(ex['en'] as List)),
                  const SizedBox(height: 8),
                  _woChipsRow('KO', List<dynamic>.from(ex['ko'] as List)),
                  const SizedBox(height: 10),
                  Text(
                    store.t(ex['why'] as String, ex['whyEnglish'] as String),
                    style: const TextStyle(
                      fontSize: 13,
                      color: KLingoColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      if (drill['kind'] == 'build')
        _buildSentenceBuilderCard(drill, store)
      else
        _buildCheckCard('wo-$_wordOrderIdx', {
          'question': drill['prompt'],
          'questionEnglish': drill['promptEnglish'],
          'choices': drill['choices'],
          'choicesEnglish': drill['choicesEnglish'],
          'answer': drill['answer'],
          'why': drill['ok'],
          'whyEnglish': drill['okEnglish'],
        }, store),
    ];
  }

  Widget _woChipsRow(String lang, List<dynamic> words) {
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        Text(
          lang,
          style: const TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w800,
            color: KLingoColors.textMuted,
          ),
        ),
        ...words.map((pair) {
          final list = List<String>.from(pair as List);
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: KLingoColors.surfaceElevated,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: KLingoColors.surfaceBorder),
            ),
            child: Text('${list[0]} (${list[1]})',
                style: const TextStyle(fontWeight: FontWeight.w700)),
          );
        }),
      ],
    );
  }

  Widget _buildSentenceBuilderCard(Map<String, dynamic> drill, StudyStore store) {
    final bank = List<String>.from(drill['bank'] as List);
    final basic = List<int>.from(drill['basic'] as List);
    final other =
        drill['other'] == null ? null : List<int>.from(drill['other'] as List);
    final punct = drill['punctuation'] as String? ?? '.';
    final builtText = _woPicked.isEmpty
        ? store.t('아래 낱말을 차례로 눌러 문장을 만드세요.', 'Tap words below in order.')
        : '${_woPicked.map((i) => bank[i]).join(' ')}${_woPicked.length == bank.length ? punct : ' …'}';

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              store.t('낱말을 눌러 문장 만들기', 'Build a sentence'),
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
            ),
            const SizedBox(height: 4),
            Text(
              '${drill['en']} · ${store.t(drill['prompt'] as String, drill['promptEnglish'] as String)}',
              style: const TextStyle(color: KLingoColors.textSecondary, fontSize: 13),
            ),
            const SizedBox(height: 10),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: KLingoColors.surfaceElevated,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                builtText,
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              children: List.generate(bank.length, (i) {
                final used = _woPicked.contains(i);
                return ActionChip(
                  label: Text(bank[i]),
                  onPressed: used
                      ? null
                      : () => setState(() {
                            _woPicked.add(i);
                            _woFeedback = null;
                          }),
                );
              }),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              children: [
                FilledButton(
                  onPressed: _woPicked.length == bank.length
                      ? () {
                          bool eq(List<int>? seq) =>
                              seq != null &&
                              seq.length == _woPicked.length &&
                              List.generate(seq.length, (i) => seq[i] == _woPicked[i])
                                  .every((b) => b);
                          setState(() {
                            if (eq(basic)) {
                              _woFeedback = store.t(
                                  drill['ok'] as String, drill['okEnglish'] as String);
                            } else if (eq(other)) {
                              _woFeedback = store.t(
                                drill['alt'] as String? ?? drill['ok'] as String,
                                drill['altEnglish'] as String? ??
                                    drill['okEnglish'] as String,
                              );
                            } else {
                              _woFeedback = store.t(
                                '동사(${bank[basic.last]})가 문장 끝에 오도록 다시 배열해 보세요.',
                                'Try putting ${bank[basic.last]} at the end of the sentence.',
                              );
                            }
                          });
                        }
                      : null,
                  child: Text(store.t('답 확인', 'Check')),
                ),
                OutlinedButton(
                  onPressed: _woPicked.isEmpty
                      ? null
                      : () => setState(() {
                            _woPicked.removeLast();
                            _woFeedback = null;
                          }),
                  child: Text(store.t('되돌리기', 'Undo')),
                ),
              ],
            ),
            if (_woFeedback != null) ...[
              const SizedBox(height: 8),
              Text(
                _woFeedback!,
                style: const TextStyle(color: KLingoColors.accentMint),
              ),
            ],
          ],
        ),
      ),
    );
  }

  List<Widget> _buildPronouns(Map<String, dynamic> data, StudyStore store) {
    final scenes = List<Map<String, dynamic>>.from(
        (data['scenes'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final sc = scenes[_pronounIdx.clamp(0, scenes.length - 1)];
    final lines = List<Map<String, dynamic>>.from(
        (sc['lines'] as List).map((e) => Map<String, dynamic>.from(e as Map)));

    return [
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: List.generate(scenes.length, (i) {
          return ChoiceChip(
            label: Text(
              store.t(scenes[i]['title'] as String, scenes[i]['titleEnglish'] as String),
            ),
            selected: i == _pronounIdx,
            onSelected: (_) => setState(() => _pronounIdx = i),
          );
        }),
      ),
      const SizedBox(height: 12),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                store.t(sc['setting'] as String, sc['settingEnglish'] as String),
                style: const TextStyle(
                  color: KLingoColors.accentGold,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 10),
              for (final line in lines)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              store.t(line['speaker'] as String,
                                  line['speakerEnglish'] as String),
                              style: const TextStyle(
                                fontSize: 12,
                                color: KLingoColors.textMuted,
                              ),
                            ),
                            Text(
                              line['ko'] as String,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              line['en'] as String,
                              style: const TextStyle(
                                fontSize: 12,
                                color: KLingoColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (line['audio'] != null)
                        IconButton(
                          icon: const Icon(Icons.volume_up_rounded),
                          onPressed: () => _play(line['audio'] as String),
                        ),
                    ],
                  ),
                ),
              const Divider(),
              Text(store.t(sc['why'] as String, sc['whyEnglish'] as String)),
              const SizedBox(height: 6),
              Text(
                store.t(sc['compare'] as String, sc['compareEnglish'] as String),
                style: const TextStyle(
                  fontSize: 13,
                  color: KLingoColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
      const SizedBox(height: 10),
      _buildCheckCard('pronouns-$_pronounIdx', {
        'question': sc['question'],
        'questionEnglish': sc['questionEnglish'],
        'choices': sc['choices'],
        'choicesEnglish': sc['choicesEnglish'],
        'answer': sc['answer'],
        'why': sc['feedback'],
        'whyEnglish': sc['feedbackEnglish'],
      }, store),
    ];
  }

  List<Widget> _buildGrammar(List<dynamic> list, StudyStore store) {
    final entries =
        list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
    final entry = entries[_grammarIdx.clamp(0, entries.length - 1)];
    final parts = List<dynamic>.from(entry['parts'] as List)
        .map((e) => List<String>.from(e as List))
        .toList();
    final activePart = parts[_grammarTokenIdx.clamp(0, parts.length - 1)];
    final more = List<dynamic>.from(entry['more'] as List)
        .map((e) => List<String>.from(e as List))
        .toList();

    return [
      Wrap(
        spacing: 6,
        runSpacing: 6,
        children: List.generate(entries.length, (i) {
          return ChoiceChip(
            label: Text(entries[i]['title'] as String),
            selected: i == _grammarIdx,
            onSelected: (_) => setState(() {
              _grammarIdx = i;
              _grammarTokenIdx = 0;
            }),
          );
        }),
      ),
      const SizedBox(height: 12),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                entry['example'] as String,
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                ),
              ),
              Text(
                entry['translation'] as String,
                style: const TextStyle(color: KLingoColors.textMuted),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: List.generate(parts.length, (i) {
                  return ChoiceChip(
                    label: Text(parts[i][0]),
                    selected: i == _grammarTokenIdx,
                    onSelected: (_) => setState(() => _grammarTokenIdx = i),
                  );
                }),
              ),
              const SizedBox(height: 10),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: KLingoColors.surfaceElevated,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  store.isEnglish ? activePart[2] : activePart[1],
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
              ),
              const SizedBox(height: 10),
              Text(
                store.t(
                  entry['contrast'] as String,
                  entry['contrastEnglish'] as String,
                ),
                style: const TextStyle(color: KLingoColors.textSecondary),
              ),
              const Divider(height: 22),
              Text(
                store.t('추가 예문', 'More examples'),
                style: const TextStyle(
                  fontWeight: FontWeight.w800,
                  color: KLingoColors.accentGold,
                ),
              ),
              const SizedBox(height: 6),
              for (final m in more)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Text('${m[0]}  —  ${m[1]}'),
                ),
            ],
          ),
        ),
      ),
      const SizedBox(height: 10),
      _buildCheckCard(
        'grammar-${entry['key']}',
        Map<String, dynamic>.from(entry['quiz'] as Map),
        store,
      ),
    ];
  }

  List<Widget> _buildRegister(Map<String, dynamic> data, StudyStore store) {
    final voices = List<Map<String, dynamic>>.from(
        (data['voices'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final honorific = Map<String, dynamic>.from(data['honorific'] as Map);
    final rewrite = Map<String, dynamic>.from(data['rewrite'] as Map);

    return [
      for (final v in voices)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Card(
            child: ListTile(
              title: Text(
                '${store.t(v['person'] as String, v['personEnglish'] as String)} · ${v['line']}',
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              subtitle: Text(store.t(v['why'] as String, v['whyEnglish'] as String)),
              trailing: IconButton(
                icon: const Icon(Icons.volume_up_rounded),
                onPressed: () => _play(v['audio'] as String),
              ),
            ),
          ),
        ),
      Card(
        child: ListTile(
          title: Text(
            honorific['line'] as String,
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
          subtitle: Text(store.t(honorific['ko'] as String, honorific['en'] as String)),
          trailing: IconButton(
            icon: const Icon(Icons.volume_up_rounded),
            onPressed: () => _play(honorific['audio'] as String),
          ),
        ),
      ),
      const SizedBox(height: 12),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                store.t('말투 바꿔 보기', 'Practice changing speech level'),
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 4),
              Text(store.t(rewrite['prompt'] as String, rewrite['promptEnglish'] as String)),
              const SizedBox(height: 8),
              TextField(
                controller: _registerInput,
                decoration: InputDecoration(
                  hintText: store.t('해요체로 입력해 보세요', 'Type polite form'),
                ),
              ),
              const SizedBox(height: 8),
              FilledButton(
                onPressed: () {
                  final ans = _registerInput.text
                      .trim()
                      .replaceAll(RegExp(r'[.!?。]+$'), '')
                      .replaceAll(RegExp(r'\s+'), ' ');
                  setState(() {
                    _registerFeedback = ans == rewrite['answer']
                        ? store.t('맞아요! 공손한 해요체로 잘 바꿨어요.', 'Correct!')
                        : store.t(
                            '예시 답안: ${rewrite['answer']}.',
                            'Try: ${rewrite['answer']}.',
                          );
                  });
                },
                child: Text(store.t('답 확인', 'Check')),
              ),
              if (_registerFeedback != null) ...[
                const SizedBox(height: 8),
                Text(
                  _registerFeedback!,
                  style: const TextStyle(color: KLingoColors.accentMint),
                ),
              ],
            ],
          ),
        ),
      ),
      const SizedBox(height: 10),
      _buildCheckCard('register', Map<String, dynamic>.from(data['check'] as Map), store),
    ];
  }

  List<Widget> _buildLoan(Map<String, dynamic> data, StudyStore store) {
    final words = List<Map<String, dynamic>>.from(
        (data['words'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final more = List<Map<String, dynamic>>.from(
        (data['more'] as List).map((e) => Map<String, dynamic>.from(e as Map)));

    return [
      for (final w in words)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${w['word']} (${w['en']})',
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w900,
                            color: KLingoColors.accentGold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(store.t(w['why'] as String, w['whyEnglish'] as String)),
                        const SizedBox(height: 4),
                        Text(
                          '${w['line']} — ${w['gloss']}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: KLingoColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton.filledTonal(
                    onPressed: () => _play(w['audio'] as String),
                    icon: const Icon(Icons.volume_up_rounded),
                  ),
                ],
              ),
            ),
          ),
        ),
      for (final m in more)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Card(
            child: ListTile(
              title: Text(
                m['title'] as String,
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
              subtitle: Text(store.t(m['ko'] as String, m['en'] as String)),
            ),
          ),
        ),
      _buildCheckCard('loan', Map<String, dynamic>.from(data['check'] as Map), store),
    ];
  }

  List<Widget> _buildSongs(Map<String, dynamic> data, StudyStore store) {
    final tracks = List<Map<String, dynamic>>.from(
        (data['tracks'] as List).map((e) => Map<String, dynamic>.from(e as Map)));
    final acc = Map<String, dynamic>.from(data['accompaniment'] as Map);
    final lyrics = List<Map<String, dynamic>>.from(
        (acc['lyrics'] as List).map((e) => Map<String, dynamic>.from(e as Map)));

    return [
      for (final t in tracks)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    t['artist'] as String,
                    style: const TextStyle(
                      fontSize: 12,
                      color: KLingoColors.accentGold,
                    ),
                  ),
                  Text(
                    store.t(t['name'] as String, t['nameEnglish'] as String),
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(store.t(t['cue'] as String, t['cueEnglish'] as String)),
                  const SizedBox(height: 4),
                  Text(
                    store.t(t['lesson'] as String, t['lessonEnglish'] as String),
                    style: const TextStyle(
                      fontSize: 13,
                      color: KLingoColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      Card(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                store.t('K-Lingo 창작 반주', 'Original K-Lingo Accompaniment'),
                style: const TextStyle(
                  fontSize: 12,
                  color: KLingoColors.accentMint,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                store.t(acc['title'] as String, acc['titleEnglish'] as String),
                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  FilledButton.icon(
                    onPressed: () => _play(acc['audio'] as String),
                    icon: const Icon(Icons.music_note_rounded),
                    label: Text(store.t('반주 듣기', 'Play accompaniment')),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton(
                    onPressed: () => widget.audioService.stop(),
                    child: Text(store.t('정지', 'Stop')),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              for (final line in lyrics)
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        line['ko'] as String,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      if (store.isEnglish)
                        Text(
                          line['en'] as String,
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
    ];
  }

  Widget _buildCheckCard(String key, Map<String, dynamic> check, StudyStore store) {
    final choicesKo = List<String>.from(check['choices'] as List);
    final choicesEn = check['choicesEnglish'] == null
        ? choicesKo
        : List<String>.from(check['choicesEnglish'] as List);
    final answer = check['answer'] as int;
    final picked = _quizSelections[key];

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              store.t('확인해 보기', 'Check your understanding'),
              style: const TextStyle(
                fontSize: 12,
                color: KLingoColors.accentGold,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              store.t(
                check['question'] as String,
                check['questionEnglish'] as String? ?? check['question'] as String,
              ),
              style: const TextStyle(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: List.generate(choicesKo.length, (i) {
                return ChoiceChip(
                  label: Text(store.isEnglish ? choicesEn[i] : choicesKo[i]),
                  selected: picked == i,
                  onSelected: (_) => setState(() => _quizSelections[key] = i),
                );
              }),
            ),
            if (picked != null) ...[
              const SizedBox(height: 8),
              Text(
                '${picked == answer ? store.t('✓ 맞아요! ', '✓ Correct! ') : store.t('다시 살펴보세요. ', 'Take another look. ')}${store.t(check['why'] as String, check['whyEnglish'] as String? ?? check['why'] as String)}',
                style: TextStyle(
                  fontSize: 13,
                  color: picked == answer
                      ? KLingoColors.accentMint
                      : KLingoColors.accentCoral,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
