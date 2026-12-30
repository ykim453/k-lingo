import 'dart:math';

class DictationDifference {
  const DictationDifference({
    required this.kind,
    required this.entered,
    required this.expected,
  });

  /// One of '교체', '추가', '덜어 쓰기'
  final String kind;
  final String entered;
  final String expected;
}

class DictationGradeResult {
  const DictationGradeResult({
    required this.score,
    required this.reference,
    required this.differences,
  });

  final int score;
  final String reference;
  final List<DictationDifference> differences;
}

class DictationGrader {
  static final RegExp _multiSpace = RegExp(r'\s+');
  static final RegExp _trailingPunct = RegExp(r'[.!?。！？]+$');

  static String normalizeAnswer(String value) {
    return value
        .trim()
        .replaceAll(_multiSpace, ' ')
        .replaceAll(_trailingPunct, '')
        .trimRight();
  }

  static DictationGradeResult grade(String inputText, String target) {
    final entered = normalizeAnswer(inputText).codeUnits;
    final expected = normalizeAnswer(target).codeUnits;
    final width = expected.length;

    final cost = <List<int>>[
      List<int>.generate(width + 1, (j) => j),
    ];

    for (var i = 1; i <= entered.length; i++) {
      final previous = cost[i - 1];
      final row = List<int>.filled(width + 1, 0);
      row[0] = i;
      for (var j = 1; j <= width; j++) {
        final subCost = previous[j - 1] + (entered[i - 1] == expected[j - 1] ? 0 : 1);
        final delCost = previous[j] + 1;
        final insCost = row[j - 1] + 1;
        row[j] = min(subCost, min(delCost, insCost));
      }
      cost.add(row);
    }

    String display(int unit) =>
        (unit >= 0xD800 && unit <= 0xDFFF) ? '\uFFFD' : String.fromCharCode(unit);

    var i = entered.length;
    var j = width;
    final differences = <DictationDifference>[];

    while (i > 0 || j > 0) {
      if (i > 0 &&
          j > 0 &&
          cost[i][j] ==
              cost[i - 1][j - 1] + (entered[i - 1] == expected[j - 1] ? 0 : 1)) {
        i--;
        j--;
        if (entered[i] != expected[j]) {
          differences.add(DictationDifference(
            kind: '교체',
            entered: display(entered[i]),
            expected: display(expected[j]),
          ));
        }
      } else if (i > 0 && cost[i][j] == cost[i - 1][j] + 1) {
        i--;
        differences.add(DictationDifference(
          kind: '덜어 쓰기',
          entered: display(entered[i]),
          expected: '',
        ));
      } else {
        j--;
        differences.add(DictationDifference(
          kind: '추가',
          entered: '',
          expected: display(expected[j]),
        ));
      }
    }

    final total = max(1, max(entered.length, width));
    final distance = cost.last.last;
    final score = ((total - distance) * 200 + total) ~/ (2 * total);

    return DictationGradeResult(
      score: score.clamp(0, 100),
      reference: target,
      differences: differences.reversed.toList(),
    );
  }
}
