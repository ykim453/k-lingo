import 'dart:convert';
import 'package:flutter/services.dart';

import '../models/study_models.dart';

class ContentRepository {
  ContentRepository({AssetBundle? bundle}) : _bundle = bundle ?? rootBundle;

  final AssetBundle _bundle;

  Future<AppCatalog> loadCatalog() async {
    final results = await Future.wait([
      _bundle.loadString('assets/data/course.json'),
      _bundle.loadString('assets/data/lessons.json'),
      _bundle.loadString('assets/data/scenarios.json'),
      _bundle.loadString('assets/data/daily_words.json'),
      _bundle.loadString('assets/data/guides.json'),
    ]);

    final courses = (jsonDecode(results[0]) as List)
        .map((e) => Course.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();

    final lessons = (jsonDecode(results[1]) as List)
        .map((e) => VideoLesson.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();

    final scenarios = (jsonDecode(results[2]) as List)
        .map((e) => CallScenario.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();

    final dailyWordDeck = DailyWordDeck.fromJson(
      Map<String, dynamic>.from(jsonDecode(results[3]) as Map),
    );

    final guidesRaw = Map<String, dynamic>.from(jsonDecode(results[4]) as Map);
    final guideTopics = (guidesRaw['topics'] as List)
        .map((e) => GuideTopicSummary.fromJson(Map<String, dynamic>.from(e as Map)))
        .toList();

    return AppCatalog(
      courses: courses,
      lessons: lessons,
      scenarios: scenarios,
      dailyWordDeck: dailyWordDeck,
      guidesRaw: guidesRaw,
      guideTopics: guideTopics,
    );
  }
}
