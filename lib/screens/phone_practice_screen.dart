import 'package:flutter/material.dart';

import '../models/study_models.dart';
import '../services/audio_service.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';
import '../widgets/poster_card.dart';

class PhonePracticeScreen extends StatefulWidget {
  const PhonePracticeScreen({
    super.key,
    required this.scenario,
    required this.store,
    required this.audioService,
  });

  final CallScenario scenario;
  final StudyStore store;
  final AudioPlaybackService audioService;

  @override
  State<PhonePracticeScreen> createState() => _PhonePracticeScreenState();
}

class _PhonePracticeScreenState extends State<PhonePracticeScreen> {
  int _turnIndex = 0;
  bool _completed = false;
  bool _showMeaning = false;
  bool _showExample = false;

  @override
  void initState() {
    super.initState();
    widget.store.touchRecent('scenario', widget.scenario.id, 0.33);
  }

  @override
  void dispose() {
    widget.audioService.stop();
    super.dispose();
  }

  Future<void> _play(String assetPath) async {
    final ok = await widget.audioService.playAsset(assetPath);
    if (!ok && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.store.t(
              '음성을 재생하지 못했어요. 볼륨을 확인한 뒤 다시 눌러 주세요.',
              'Could not play audio. Check volume and try again.',
            ),
          ),
        ),
      );
    }
  }

  void _nextTurn() {
    widget.audioService.stop();
    if (_turnIndex + 1 >= widget.scenario.turns.length) {
      widget.store.touchRecent('scenario', widget.scenario.id, 1.0);
      setState(() => _completed = true);
    } else {
      setState(() {
        _turnIndex++;
        _showMeaning = false;
        _showExample = false;
      });
      widget.store.touchRecent(
        'scenario',
        widget.scenario.id,
        (_turnIndex + 1) / widget.scenario.turns.length,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final sc = widget.scenario;
    final store = widget.store;

    return Scaffold(
      appBar: AppBar(
        title: Text(store.t(sc.title, sc.titleEnglish)),
      ),
      body: _completed ? _buildReview(sc, store) : _buildTurn(sc, store),
    );
  }

  Widget _buildTurn(CallScenario sc, StudyStore store) {
    final turn = sc.turns[_turnIndex];
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 32),
      children: [
        // Call Prompt Card
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            gradient: const LinearGradient(
              colors: [Color(0xFF21314F), Color(0xFF141824)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            border: Border.all(color: KLingoColors.surfaceBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(
                    Icons.phone_in_talk_rounded,
                    color: KLingoColors.accentGold,
                    size: 18,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    store.t(sc.partner, sc.partnerEnglish),
                    style: const TextStyle(
                      color: KLingoColors.accentGold,
                      fontWeight: FontWeight.w700,
                      fontSize: 13,
                    ),
                  ),
                  const Spacer(),
                  Text(
                    '${_turnIndex + 1} / ${sc.turns.length}',
                    style: const TextStyle(
                      color: KLingoColors.textSecondary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                turn.question,
                style: const TextStyle(
                  fontSize: 21,
                  fontWeight: FontWeight.w900,
                  height: 1.3,
                ),
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilledButton.icon(
                    onPressed: () => _play(turn.questionAudio),
                    icon: const Icon(Icons.volume_up_rounded, size: 18),
                    label: Text(store.t('질문 듣기', 'Listen to question')),
                  ),
                  OutlinedButton(
                    onPressed: () =>
                        setState(() => _showMeaning = !_showMeaning),
                    child: Text(
                      _showMeaning
                          ? store.t('영어 뜻 숨기기', 'Hide meaning')
                          : store.t('영어 뜻 보기', 'Show meaning'),
                    ),
                  ),
                ],
              ),
              if (_showMeaning) ...[
                const SizedBox(height: 10),
                Text(
                  turn.meaning,
                  style: const TextStyle(
                    color: KLingoColors.textSecondary,
                    fontSize: 14,
                  ),
                ),
              ],
            ],
          ),
        ),

        // Your Turn Cue & Example
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  store.t('내 차례', 'Your turn'),
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: KLingoColors.accentMint,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  store.t(turn.cue, turn.cueEnglish),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 10),
                TextButton.icon(
                  onPressed: () => setState(() => _showExample = !_showExample),
                  icon: Icon(
                    _showExample
                        ? Icons.expand_less_rounded
                        : Icons.expand_more_rounded,
                  ),
                  label: Text(store.t('답변 예시 보기', 'Show example answer')),
                ),
                if (_showExample)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: KLingoColors.surfaceElevated,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          turn.example,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 8),
                        OutlinedButton.icon(
                          onPressed: () => _play(turn.exampleAudio),
                          icon: const Icon(Icons.volume_up_rounded, size: 18),
                          label: Text(store.t('예시 듣기', 'Listen to example')),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),

        // Embedded Sentence Correction
        const SizedBox(height: 14),
        SentenceCorrectionPanel(
          key: ValueKey('${sc.id}-$_turnIndex'),
          store: store,
          hintText: store.t(
            '소리 내어 말한 답변을 입력해 교정해 보세요',
            'Type your spoken reply to check grammar & particles',
          ),
        ),

        const SizedBox(height: 16),
        FilledButton.icon(
          onPressed: _nextTurn,
          icon: const Icon(Icons.arrow_forward_rounded),
          label: Text(
            _turnIndex + 1 == sc.turns.length
                ? store.t('통화 연습 마치기', 'Finish call practice')
                : store.t('다음 질문으로', 'Next question'),
          ),
        ),
      ],
    );
  }

  Widget _buildReview(CallScenario sc, StudyStore store) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 32),
      children: [
        Text(
          store.t('통화 연습을 마쳤어요!', 'Call practice complete!'),
          style: const TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.w900,
            color: KLingoColors.accentMint,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          store.t(
            '${sc.title} · 질문과 예시 답변을 다시 들어 보세요.',
            '${sc.titleEnglish} · Replay questions and example answers.',
          ),
          style: const TextStyle(color: KLingoColors.textSecondary),
        ),
        const SizedBox(height: 16),
        for (var i = 0; i < sc.turns.length; i++)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Q${i + 1}. ${sc.turns[i].question}',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 15,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${store.t('예시', 'Example')}: ${sc.turns[i].example}',
                      style: const TextStyle(
                        color: KLingoColors.accentGold,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      children: [
                        OutlinedButton.icon(
                          onPressed: () => _play(sc.turns[i].questionAudio),
                          icon: const Icon(Icons.volume_up_rounded, size: 16),
                          label: Text(store.t('질문 듣기', 'Question')),
                        ),
                        OutlinedButton.icon(
                          onPressed: () => _play(sc.turns[i].exampleAudio),
                          icon: const Icon(Icons.volume_up_rounded, size: 16),
                          label: Text(store.t('예시 듣기', 'Example')),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        const SizedBox(height: 8),
        FilledButton(
          onPressed: () {
            setState(() {
              _turnIndex = 0;
              _completed = false;
              _showMeaning = false;
              _showExample = false;
            });
          },
          child: Text(store.t('처음부터 다시 연습하기', 'Practice again')),
        ),
      ],
    );
  }
}
