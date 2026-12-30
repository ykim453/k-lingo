import '../models/study_models.dart';

class DailyWordPicker {
  static String dateKey([DateTime? date]) {
    final d = date ?? DateTime.now();
    final y = d.year.toString().padLeft(4, '0');
    final m = d.month.toString().padLeft(2, '0');
    final day = d.day.toString().padLeft(2, '0');
    return '$y-$m-$day';
  }

  /// Deterministic 5 words per calendar day from the bundled 210-word deck.
  static List<DailyWordEntry> forDay(DailyWordDeck deck, String dayKey) {
    final parsed = DateTime.tryParse('${dayKey}T00:00:00Z');
    final expanded = DateTime.tryParse('${deck.expandedStartDate}T00:00:00Z');
    if (parsed == null || expanded == null || deck.words.isEmpty) {
      return const [];
    }

    final dayNumber = parsed.millisecondsSinceEpoch ~/ Duration.millisecondsPerDay;
    final expandedStart =
        expanded.millisecondsSinceEpoch ~/ Duration.millisecondsPerDay;

    final cycle = dayNumber < expandedStart ? deck.legacyCount : deck.words.length;
    if (cycle <= 0) return const [];

    final index = dayNumber < expandedStart
        ? dayNumber * 5
        : deck.legacyCount + (dayNumber - expandedStart) * 5;
    final offset = ((index % cycle) + cycle) % cycle;

    final end = (offset + 5).clamp(0, deck.words.length);
    return deck.words.sublist(offset, end);
  }
}
