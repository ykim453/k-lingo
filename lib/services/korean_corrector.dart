class CorrectionResult {
  const CorrectionResult({
    required this.original,
    required this.corrected,
    required this.reasonsKo,
    required this.reasonsEn,
  });

  final String original;
  final String corrected;
  final List<String> reasonsKo;
  final List<String> reasonsEn;

  bool get hasChanges => corrected != original;
}

class _SpellingRule {
  const _SpellingRule(this.pattern, this.replacement, this.ko, this.en);

  final RegExp pattern;
  final String replacement;
  final String ko;
  final String en;
}

class KoreanCorrector {
  static final RegExp koreanRegex = RegExp(r'[가-힣]');

  static final List<_SpellingRule> _spellingRules = [
    _SpellingRule(
      RegExp(r'되요(?=$|[\s.!?~])'),
      '돼요',
      '‘되어요’의 준말은 ‘돼요’예요.',
      'The short form of 되어요 is 돼요.',
    ),
    _SpellingRule(
      RegExp(r'됬'),
      '됐',
      '‘되었’은 ‘됐’으로 줄여요.',
      '되었 contracts to 됐.',
    ),
    _SpellingRule(
      RegExp(r'할께요'),
      '할게요',
      '약속을 나타내는 어미는 ‘-ㄹ게요’로 적어요.',
      'Write -ㄹ게요 when saying what you will do.',
    ),
    _SpellingRule(
      RegExp(r'갈께요'),
      '갈게요',
      '약속을 나타내는 어미는 ‘-ㄹ게요’로 적어요.',
      'Write -ㄹ게요 when saying what you will do.',
    ),
    _SpellingRule(
      RegExp(r'갈꺼예요'),
      '갈 거예요',
      '예정을 말할 때 ‘갈 거예요’처럼 ‘거’를 띄어 써요.',
      'Leave a space before 거 when expressing a plan, as in 갈 거예요.',
    ),
    _SpellingRule(
      RegExp(r'거에요(?=$|[\s.!?~])'),
      '거예요',
      '받침이 없는 ‘거’에는 ‘예요’를 붙여요.',
      'Attach 예요 to 거 because 거 ends in a vowel.',
    ),
    _SpellingRule(
      RegExp(r'아니예요'),
      '아니에요',
      '‘아니다’의 공손한 표현은 ‘아니에요’예요.',
      'The polite form of 아니다 is 아니에요.',
    ),
    _SpellingRule(
      RegExp(r'([가-힣]+고)(싶(?:어요|습니다|어|다))'),
      r'$1 $2',
      '희망을 나타내는 ‘-고 싶다’는 띄어 써요.',
      'Leave a space before 싶다 when saying what you want to do.',
    ),
    _SpellingRule(
      RegExp(r'([갈올할볼될쉴])(?:꺼예요|거예요)'),
      r'$1 거예요',
      '의존 명사 ‘거’는 앞말과 띄어 써요.',
      'Leave a space between 거 and the word before it.',
    ),
    _SpellingRule(
      RegExp(r'할수(?=\s*있|\s*없)'),
      '할 수',
      '가능을 나타내는 ‘수’는 앞말과 띄어 써요.',
      'Leave a space before 수 when talking about ability.',
    ),
    _SpellingRule(
      RegExp(r'수(있어요|없어요)'),
      r'수 $1',
      '‘수 있어요’, ‘수 없어요’처럼 띄어 써요.',
      'Separate 수 from 있어요 or 없어요 with a space.',
    ),
    _SpellingRule(
      RegExp(r'몇일'),
      '며칠',
      '날짜나 날의 수를 물을 때 ‘며칠’이라고 써요.',
      'Write 며칠 when asking about a date or number of days.',
    ),
  ];

  static final RegExp _particleRegex = RegExp(
    r'(?<![가-힣])(객실|호텔|방|자리|예약|식당|시간|금요일|저녁|약속|내일|친구|학교|한국어|영어|이름|학생|사람|선생님|커피|물|밥|책|차|사과|스테이크|지하철역|버스|카페|날씨)(을|를|은|는|이|가)(?=$|[\s.,?!~])',
  );

  static const Map<String, List<String>> _endings = {
    '을': ['를', '을'],
    '를': ['를', '을'],
    '은': ['는', '은'],
    '는': ['는', '은'],
    '이': ['가', '이'],
    '가': ['가', '이'],
  };

  static bool containsKorean(String text) => koreanRegex.hasMatch(text);

  static CorrectionResult check(String input) {
    final original = input.trim();
    var corrected = original;
    final reasonsKo = <String>[];
    final reasonsEn = <String>[];

    for (final rule in _spellingRules) {
      final next = corrected.replaceAllMapped(rule.pattern, (match) {
        if (rule.replacement.contains(r'$1')) {
          var replaced = rule.replacement;
          for (var g = 1; g <= match.groupCount; g++) {
            replaced = replaced.replaceAll('\$$g', match.group(g) ?? '');
          }
          return replaced;
        }
        return rule.replacement;
      });
      if (next != corrected) {
        corrected = next;
        if (!reasonsKo.contains(rule.ko)) {
          reasonsKo.add(rule.ko);
          reasonsEn.add(rule.en);
        }
      }
    }

    corrected = corrected.replaceAllMapped(_particleRegex, (match) {
      final noun = match.group(1)!;
      final particle = match.group(2)!;
      final lastCode = noun.codeUnitAt(noun.length - 1);
      final hasFinal = (lastCode - 0xAC00) % 28 != 0;
      final right = _endings[particle]![hasFinal ? 1 : 0];
      if (right == particle) return match.group(0)!;
      final ko = '‘$noun’${hasFinal ? '은 받침이 있어요.' : '는 받침이 없어요.'} 여기서 쓸 조사는 ‘$right’입니다.';
      final en =
          'Use the particle $right after $noun. Its final sound determines the form.';
      if (!reasonsKo.contains(ko)) {
        reasonsKo.add(ko);
        reasonsEn.add(en);
      }
      return '$noun$right';
    });

    return CorrectionResult(
      original: original,
      corrected: corrected,
      reasonsKo: reasonsKo,
      reasonsEn: reasonsEn,
    );
  }
}
