import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/study_models.dart';

class StudyStore extends ChangeNotifier {
  StudyStore(this._prefs) {
    _hydrate();
  }

  static const String _kLanguage = 'klingo.ui.language.v1';
  static const String _kSavedSegments = 'klingo.saved.segments.v1';
  static const String _kMyListCourses = 'klingo.mylist.courses.v1';
  static const String _kLessonProgress = 'klingo.lesson.progress.v1';
  static const String _kAttempts = 'klingo.practice.attempts.v1';
  static const String _kDailyLearned = 'klingo.daily.learned.v1';
  static const String _kRecentItems = 'klingo.recent.items.v1';
  static const String _kReminderTime = 'klingo.reminder.time.v1';
  static const String _kReminderEnabled = 'klingo.reminder.enabled.v1';

  final SharedPreferences _prefs;

  String _language = 'ko';
  final Set<int> _savedSegmentIds = {};
  final Set<String> _myListCourseIds = {};
  final Map<int, LessonProgressRecord> _lessonProgress = {};
  final List<PracticeAttempt> _attempts = [];
  final Map<String, Set<String>> _dailyLearned = {};
  final List<RecentStudyItem> _recentItems = [];
  String _reminderTime = '20:00';
  bool _reminderEnabled = false;

  String get language => _language;
  bool get isEnglish => _language == 'en';
  Set<int> get savedSegmentIds => Set.unmodifiable(_savedSegmentIds);
  Set<String> get myListCourseIds => Set.unmodifiable(_myListCourseIds);
  Map<int, LessonProgressRecord> get lessonProgress =>
      Map.unmodifiable(_lessonProgress);
  List<PracticeAttempt> get attempts => List.unmodifiable(_attempts);
  List<RecentStudyItem> get recentItems => List.unmodifiable(_recentItems);
  String get reminderTime => _reminderTime;
  bool get reminderEnabled => _reminderEnabled;

  String t(String ko, String en) => isEnglish ? en : ko;

  void _hydrate() {
    _language = _prefs.getString(_kLanguage) == 'en' ? 'en' : 'ko';

    final savedRaw = _prefs.getStringList(_kSavedSegments) ?? const [];
    _savedSegmentIds
      ..clear()
      ..addAll(savedRaw.map(int.tryParse).whereType<int>());

    _myListCourseIds
      ..clear()
      ..addAll(_prefs.getStringList(_kMyListCourses) ?? const []);

    _lessonProgress.clear();
    final progressRaw = _prefs.getString(_kLessonProgress);
    if (progressRaw != null) {
      try {
        final list = jsonDecode(progressRaw) as List;
        for (final item in list) {
          final rec =
              LessonProgressRecord.fromJson(Map<String, dynamic>.from(item as Map));
          _lessonProgress[rec.lessonId] = rec;
        }
      } catch (_) {}
    }

    _attempts.clear();
    final attemptsRaw = _prefs.getString(_kAttempts);
    if (attemptsRaw != null) {
      try {
        final list = jsonDecode(attemptsRaw) as List;
        _attempts.addAll(
          list.map((e) => PracticeAttempt.fromJson(Map<String, dynamic>.from(e as Map))),
        );
      } catch (_) {}
    }

    _dailyLearned.clear();
    final dailyRaw = _prefs.getString(_kDailyLearned);
    if (dailyRaw != null) {
      try {
        final map = Map<String, dynamic>.from(jsonDecode(dailyRaw) as Map);
        for (final entry in map.entries) {
          _dailyLearned[entry.key] = Set<String>.from(entry.value as List);
        }
      } catch (_) {}
    }

    _recentItems.clear();
    final recentRaw = _prefs.getString(_kRecentItems);
    if (recentRaw != null) {
      try {
        final list = jsonDecode(recentRaw) as List;
        _recentItems.addAll(
          list.map((e) => RecentStudyItem.fromJson(Map<String, dynamic>.from(e as Map))),
        );
      } catch (_) {}
    }

    _reminderTime = _prefs.getString(_kReminderTime) ?? '20:00';
    _reminderEnabled = _prefs.getBool(_kReminderEnabled) ?? false;
  }

  Future<void> setLanguage(String lang) async {
    final normalized = lang == 'en' ? 'en' : 'ko';
    if (_language == normalized) return;
    _language = normalized;
    await _prefs.setString(_kLanguage, _language);
    notifyListeners();
  }

  Future<void> toggleLanguage() => setLanguage(isEnglish ? 'ko' : 'en');

  bool isSegmentSaved(int segmentId) => _savedSegmentIds.contains(segmentId);

  Future<void> toggleSavedSegment(int segmentId) async {
    if (_savedSegmentIds.contains(segmentId)) {
      _savedSegmentIds.remove(segmentId);
    } else {
      _savedSegmentIds.add(segmentId);
    }
    await _prefs.setStringList(
      _kSavedSegments,
      _savedSegmentIds.map((e) => e.toString()).toList(),
    );
    notifyListeners();
  }

  bool isCourseInMyList(String courseId) => _myListCourseIds.contains(courseId);

  Future<void> toggleMyListCourse(String courseId) async {
    if (_myListCourseIds.contains(courseId)) {
      _myListCourseIds.remove(courseId);
    } else {
      _myListCourseIds.add(courseId);
    }
    await _prefs.setStringList(_kMyListCourses, _myListCourseIds.toList());
    notifyListeners();
  }

  Future<void> recordLessonQuiz(int lessonId, int score) async {
    _lessonProgress[lessonId] = LessonProgressRecord(
      lessonId: lessonId,
      score: score,
      completedAtIso: DateTime.now().toIso8601String(),
    );
    await _prefs.setString(
      _kLessonProgress,
      jsonEncode(_lessonProgress.values.map((e) => e.toJson()).toList()),
    );
    await touchRecent('lesson', lessonId.toString(), 1.0);
  }

  int? firstDictationScore(String lessonId, String taskId) {
    for (var i = _attempts.length - 1; i >= 0; i--) {
      final a = _attempts[i];
      if (a.type == 'dictation' && a.lessonId == lessonId && a.taskId == taskId) {
        return a.score;
      }
    }
    return null;
  }

  int? latestDictationScore(String lessonId, String taskId) {
    for (final a in _attempts) {
      if (a.type == 'dictation' && a.lessonId == lessonId && a.taskId == taskId) {
        return a.score;
      }
    }
    return null;
  }

  Future<void> addAttempt(PracticeAttempt attempt, {double? courseProgress}) async {
    _attempts.insert(0, attempt);
    if (_attempts.length > 50) {
      _attempts.removeRange(50, _attempts.length);
    }
    await _prefs.setString(
      _kAttempts,
      jsonEncode(_attempts.map((e) => e.toJson()).toList()),
    );
    await touchRecent('course', attempt.lessonId, courseProgress ?? 0.5);
  }

  double courseCompletionRatio(Course course) {
    final totalTasks = course.items.length + 1; // dictation items + writing
    if (totalTasks == 0) return 0;
    var done = 0;
    for (final item in course.items) {
      if (_attempts.any(
        (a) => a.type == 'dictation' && a.lessonId == course.id && a.taskId == item.id,
      )) {
        done++;
      }
    }
    if (_attempts.any((a) => a.type == 'writing' && a.lessonId == course.id)) {
      done++;
    }
    return (done / totalTasks).clamp(0.0, 1.0);
  }

  int completedCourseCount(List<Course> courses) =>
      courses.where((c) => courseCompletionRatio(c) >= 1.0).length;

  int? get averageDictationScore {
    final scores = _attempts
        .where((a) => a.type == 'dictation' && a.score != null)
        .map((a) => a.score!)
        .toList();
    if (scores.isEmpty) return null;
    return (scores.reduce((a, b) => a + b) / scores.length).round();
  }

  int? get averageQuizScore {
    if (_lessonProgress.isEmpty) return null;
    final total = _lessonProgress.values.fold<int>(0, (sum, r) => sum + r.score);
    return (total / _lessonProgress.length).round();
  }

  Set<String> learnedWordsForDay(String dayKey) =>
      Set.unmodifiable(_dailyLearned[dayKey] ?? const {});

  int get totalLearnedWordChecks =>
      _dailyLearned.values.expand((s) => s).toSet().length;

  Future<void> toggleDailyWord(String dayKey, String word) async {
    final set = _dailyLearned.putIfAbsent(dayKey, () => <String>{});
    if (set.contains(word)) {
      set.remove(word);
    } else {
      set.add(word);
    }
    await _prefs.setString(
      _kDailyLearned,
      jsonEncode(_dailyLearned.map((k, v) => MapEntry(k, v.toList()))),
    );
    notifyListeners();
  }

  Future<void> saveReminder({required bool enabled, required String time}) async {
    _reminderEnabled = enabled;
    _reminderTime = time;
    await _prefs.setBool(_kReminderEnabled, enabled);
    await _prefs.setString(_kReminderTime, time);
    notifyListeners();
  }

  Future<void> touchRecent(String kind, String id, double progress) async {
    _recentItems.removeWhere((item) => item.kind == kind && item.id == id);
    _recentItems.insert(
      0,
      RecentStudyItem(
        kind: kind,
        id: id,
        progress: progress.clamp(0.0, 1.0),
        updatedAtIso: DateTime.now().toIso8601String(),
      ),
    );
    if (_recentItems.length > 12) {
      _recentItems.removeRange(12, _recentItems.length);
    }
    await _prefs.setString(
      _kRecentItems,
      jsonEncode(_recentItems.map((e) => e.toJson()).toList()),
    );
    notifyListeners();
  }

  Future<void> resetAllProgress() async {
    _savedSegmentIds.clear();
    _myListCourseIds.clear();
    _lessonProgress.clear();
    _attempts.clear();
    _dailyLearned.clear();
    _recentItems.clear();
    _reminderEnabled = false;
    await Future.wait([
      _prefs.remove(_kSavedSegments),
      _prefs.remove(_kMyListCourses),
      _prefs.remove(_kLessonProgress),
      _prefs.remove(_kAttempts),
      _prefs.remove(_kDailyLearned),
      _prefs.remove(_kRecentItems),
      _prefs.remove(_kReminderEnabled),
    ]);
    notifyListeners();
  }
}
