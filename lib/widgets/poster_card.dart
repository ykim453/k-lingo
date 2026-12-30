import 'package:flutter/material.dart';

import '../services/korean_corrector.dart';
import '../services/study_store.dart';
import '../theme/klingo_theme.dart';

List<Color> levelGradient(String level) {
  switch (level) {
    case '초급':
      return const [Color(0xFF1F3B4D), Color(0xFF111C28)];
    case '중급':
      return const [Color(0xFF4A2535), Color(0xFF1B121D)];
    case '고급':
      return const [Color(0xFF4B3719), Color(0xFF1A1612)];
    default:
      return const [Color(0xFF282C3E), Color(0xFF14161F)];
  }
}

Color levelBadgeColor(String level) {
  switch (level) {
    case '초급':
      return KLingoColors.accentMint;
    case '중급':
      return KLingoColors.accentGold;
    case '고급':
      return KLingoColors.accentCoral;
    default:
      return KLingoColors.accentBlue;
  }
}

String localizedLevel(String level, bool isEnglish) {
  if (!isEnglish) return level;
  switch (level) {
    case '전체':
      return 'All';
    case '초급':
      return 'Beginner';
    case '중급':
      return 'Intermediate';
    case '고급':
      return 'Advanced';
    default:
      return level;
  }
}

class SectionRailHeader extends StatelessWidget {
  const SectionRailHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.actionLabel,
    this.onAction,
  });

  final String title;
  final String? subtitle;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: KLingoColors.textPrimary,
                    letterSpacing: -0.3,
                  ),
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle!,
                    style: const TextStyle(
                      fontSize: 12,
                      color: KLingoColors.textSecondary,
                    ),
                  ),
                ],
              ],
            ),
          ),
          if (actionLabel != null && onAction != null)
            TextButton(
              onPressed: onAction,
              style: TextButton.styleFrom(
                foregroundColor: KLingoColors.accentGold,
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              ),
              child: Text(
                actionLabel!,
                style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
              ),
            ),
        ],
      ),
    );
  }
}

class NetflixPosterCard extends StatelessWidget {
  const NetflixPosterCard({
    super.key,
    required this.badge,
    required this.title,
    required this.subtitle,
    required this.gradientColors,
    required this.onTap,
    this.badgeColor = KLingoColors.accentRed,
    this.emblemText,
    this.emblemIcon,
    this.progress,
    this.footerTag,
    this.width = 176,
    this.height = 224,
  });

  final String badge;
  final Color badgeColor;
  final String title;
  final String subtitle;
  final List<Color> gradientColors;
  final VoidCallback onTap;
  final String? emblemText;
  final IconData? emblemIcon;
  final double? progress;
  final String? footerTag;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      height: height,
      child: Material(
        color: KLingoColors.surface,
        borderRadius: BorderRadius.circular(14),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: gradientColors,
              ),
              border: Border.all(color: KLingoColors.surfaceBorder),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Stack(
              children: [
                if (emblemText != null)
                  Positioned(
                    right: -6,
                    top: 10,
                    child: Text(
                      emblemText!,
                      style: TextStyle(
                        fontSize: 64,
                        fontWeight: FontWeight.w900,
                        color: Colors.white.withValues(alpha: 0.08),
                      ),
                    ),
                  )
                else if (emblemIcon != null)
                  Positioned(
                    right: 8,
                    top: 14,
                    child: Icon(
                      emblemIcon,
                      size: 56,
                      color: Colors.white.withValues(alpha: 0.10),
                    ),
                  ),
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          Colors.transparent,
                          Colors.black.withValues(alpha: 0.55),
                          Colors.black.withValues(alpha: 0.88),
                        ],
                        stops: const [0.0, 0.55, 1.0],
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: badgeColor.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(6),
                          border: Border.all(
                            color: badgeColor.withValues(alpha: 0.5),
                          ),
                        ),
                        child: Text(
                          badge,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            color: badgeColor,
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      const Spacer(),
                      Text(
                        title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: KLingoColors.textPrimary,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          height: 1.25,
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        subtitle,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: KLingoColors.textSecondary,
                          fontSize: 12,
                          height: 1.3,
                        ),
                      ),
                      if (footerTag != null) ...[
                        const SizedBox(height: 8),
                        Text(
                          footerTag!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: KLingoColors.accentGold,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                      if (progress != null) ...[
                        const SizedBox(height: 8),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(4),
                          child: LinearProgressIndicator(
                            value: progress!.clamp(0.0, 1.0),
                            minHeight: 4,
                            backgroundColor: Colors.white24,
                            valueColor: const AlwaysStoppedAnimation<Color>(
                              KLingoColors.accentRed,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class SentenceCorrectionPanel extends StatefulWidget {
  const SentenceCorrectionPanel({
    super.key,
    required this.store,
    this.hintText,
    this.initialText = '',
  });

  final StudyStore store;
  final String? hintText;
  final String initialText;

  @override
  State<SentenceCorrectionPanel> createState() => _SentenceCorrectionPanelState();
}

class _SentenceCorrectionPanelState extends State<SentenceCorrectionPanel> {
  late final TextEditingController _controller;
  CorrectionResult? _result;
  String? _error;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialText);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _check() {
    final text = _controller.text.trim();
    if (text.isEmpty || !KoreanCorrector.containsKorean(text)) {
      setState(() {
        _result = null;
        _error = widget.store.t(
          '교정할 한국어 문장을 입력해 주세요.',
          'Enter a Korean sentence to check.',
        );
      });
      return;
    }
    setState(() {
      _error = null;
      _result = KoreanCorrector.check(text);
    });
  }

  @override
  Widget build(BuildContext context) {
    final store = widget.store;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              store.t('내가 말하고 싶은 한국어 문장', 'Your Korean sentence'),
              style: const TextStyle(
                fontWeight: FontWeight.w700,
                fontSize: 15,
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _controller,
              maxLines: 3,
              maxLength: 360,
              decoration: InputDecoration(
                hintText: widget.hintText ??
                    store.t(
                      '예: 객실를 예약하고싶어요.',
                      'e.g. 객실를 예약하고싶어요.',
                    ),
              ),
              onChanged: (_) {
                if (_error != null) setState(() => _error = null);
              },
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                FilledButton.icon(
                  onPressed: _check,
                  icon: const Icon(Icons.auto_fix_high, size: 18),
                  label: Text(store.t('문장 교정받기', 'Check sentence')),
                ),
                const SizedBox(width: 8),
                OutlinedButton(
                  onPressed: () {
                    _controller.clear();
                    setState(() {
                      _result = null;
                      _error = null;
                    });
                  },
                  child: Text(store.t('지우기', 'Clear')),
                ),
              ],
            ),
            if (_error != null) ...[
              const SizedBox(height: 10),
              Text(
                _error!,
                style: const TextStyle(color: KLingoColors.accentCoral),
              ),
            ],
            if (_result != null) ...[
              const SizedBox(height: 14),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: KLingoColors.surfaceElevated,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: _result!.hasChanges
                        ? KLingoColors.accentGold.withValues(alpha: 0.6)
                        : KLingoColors.accentMint.withValues(alpha: 0.6),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      store.t('기본 규칙 교정 (오프라인)', 'Basic rule check (Offline)'),
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: KLingoColors.accentGold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (_result!.hasChanges) ...[
                      Text(
                        store.t('내 문장', 'Your sentence'),
                        style: const TextStyle(
                          fontSize: 12,
                          color: KLingoColors.textMuted,
                        ),
                      ),
                      Text(
                        _result!.original,
                        style: const TextStyle(
                          fontSize: 14,
                          color: KLingoColors.textSecondary,
                          decoration: TextDecoration.lineThrough,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        store.t('교정 제안', 'Suggested correction'),
                        style: const TextStyle(
                          fontSize: 12,
                          color: KLingoColors.accentMint,
                        ),
                      ),
                      Text(
                        _result!.corrected,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: KLingoColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 10),
                      for (final reason in (store.isEnglish
                          ? _result!.reasonsEn
                          : _result!.reasonsKo))
                        Padding(
                          padding: const EdgeInsets.only(bottom: 4),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                '• ',
                                style: TextStyle(color: KLingoColors.accentGold),
                              ),
                              Expanded(
                                child: Text(
                                  reason,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    color: KLingoColors.textSecondary,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                    ] else
                      Text(
                        store.t(
                          '기본 규칙에서 고칠 부분을 찾지 못했어요. 자연스럽게 잘 썼어요!',
                          'No rule issues found. Looks good!',
                        ),
                        style: const TextStyle(
                          fontSize: 14,
                          color: KLingoColors.accentMint,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
