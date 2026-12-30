class CourseNote {
  const CourseNote({
    required this.title,
    required this.explanation,
    required this.explanationEnglish,
    required this.example,
    required this.translation,
  });

  final String title;
  final String explanation;
  final String explanationEnglish;
  final String example;
  final String translation;

  factory CourseNote.fromJson(Map<String, dynamic> json) => CourseNote(
        title: json['title'] as String? ?? '',
        explanation: json['explanation'] as String? ?? '',
        explanationEnglish: json['explanationEnglish'] as String? ?? '',
        example: json['example'] as String? ?? '',
        translation: json['translation'] as String? ?? '',
      );
}

class DictationItem {
  const DictationItem({
    required this.id,
    required this.answer,
    required this.audio,
  });

  final String id;
  final String answer;
  final String audio;

  factory DictationItem.fromJson(Map<String, dynamic> json) => DictationItem(
        id: json['id'] as String? ?? '',
        answer: json['answer'] as String? ?? '',
        audio: json['audio'] as String? ?? 'audio/study/${json['id']}.wav',
      );
}

class Course {
  const Course({
    required this.id,
    required this.level,
    required this.title,
    required this.titleEnglish,
    required this.objective,
    required this.objectiveEnglish,
    required this.topics,
    required this.prompts,
    required this.examples,
    required this.notes,
    required this.items,
  });

  final String id;
  final String level;
  final String title;
  final String titleEnglish;
  final String objective;
  final String objectiveEnglish;
  final List<String> topics;
  final List<String> prompts;
  final List<String> examples;
  final List<CourseNote> notes;
  final List<DictationItem> items;

  factory Course.fromJson(Map<String, dynamic> json) => Course(
        id: json['id'] as String,
        level: json['level'] as String,
        title: json['title'] as String,
        titleEnglish: json['titleEnglish'] as String? ?? json['title'] as String,
        objective: json['objective'] as String? ?? '',
        objectiveEnglish:
            json['objectiveEnglish'] as String? ?? json['objective'] as String? ?? '',
        topics: List<String>.from(json['topics'] as List? ?? const []),
        prompts: List<String>.from(json['prompts'] as List? ?? const []),
        examples: List<String>.from(json['examples'] as List? ?? const []),
        notes: (json['notes'] as List? ?? const [])
            .map((e) => CourseNote.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        items: (json['items'] as List? ?? const [])
            .map((e) => DictationItem.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class LessonSegment {
  const LessonSegment({
    required this.id,
    required this.start,
    required this.end,
    required this.ko,
    required this.en,
    required this.note,
    required this.noteEnglish,
  });

  final int id;
  final int start;
  final int end;
  final String ko;
  final String en;
  final String note;
  final String noteEnglish;

  factory LessonSegment.fromJson(Map<String, dynamic> json) => LessonSegment(
        id: json['id'] as int,
        start: json['start'] as int,
        end: json['end'] as int,
        ko: json['ko'] as String,
        en: json['en'] as String,
        note: json['note'] as String,
        noteEnglish: json['noteEnglish'] as String? ?? json['note'] as String,
      );
}

class LessonQuestion {
  const LessonQuestion({
    required this.id,
    required this.text,
    required this.textEnglish,
    required this.choices,
    this.choicesEnglish,
    required this.answer,
    required this.explanation,
    required this.explanationEnglish,
  });

  final int id;
  final String text;
  final String textEnglish;
  final List<String> choices;
  final List<String>? choicesEnglish;
  final int answer;
  final String explanation;
  final String explanationEnglish;

  factory LessonQuestion.fromJson(Map<String, dynamic> json) => LessonQuestion(
        id: json['id'] as int,
        text: json['text'] as String,
        textEnglish: json['textEnglish'] as String? ?? json['text'] as String,
        choices: List<String>.from(json['choices'] as List),
        choicesEnglish: json['choicesEnglish'] == null
            ? null
            : List<String>.from(json['choicesEnglish'] as List),
        answer: json['answer'] as int,
        explanation: json['explanation'] as String,
        explanationEnglish:
            json['explanationEnglish'] as String? ?? json['explanation'] as String,
      );
}

class VideoLesson {
  const VideoLesson({
    required this.id,
    required this.title,
    required this.titleEnglish,
    required this.topic,
    required this.topicEnglish,
    required this.icon,
    required this.description,
    required this.descriptionEnglish,
    required this.videoAsset,
    required this.segments,
    required this.questions,
  });

  final int id;
  final String title;
  final String titleEnglish;
  final String topic;
  final String topicEnglish;
  final String icon;
  final String description;
  final String descriptionEnglish;
  final String videoAsset;
  final List<LessonSegment> segments;
  final List<LessonQuestion> questions;

  factory VideoLesson.fromJson(Map<String, dynamic> json) => VideoLesson(
        id: json['id'] as int,
        title: json['title'] as String,
        titleEnglish: json['titleEnglish'] as String? ?? json['title'] as String,
        topic: json['topic'] as String,
        topicEnglish: json['topicEnglish'] as String? ?? json['topic'] as String,
        icon: json['icon'] as String? ?? '🎬',
        description: json['description'] as String? ?? '',
        descriptionEnglish: json['descriptionEnglish'] as String? ??
            json['description'] as String? ??
            '',
        videoAsset: json['videoAsset'] as String? ?? 'assets/videos/lesson-${json['id']}.mp4',
        segments: (json['segments'] as List)
            .map((e) => LessonSegment.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        questions: (json['questions'] as List)
            .map((e) => LessonQuestion.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class CallTurn {
  const CallTurn({
    required this.question,
    required this.meaning,
    required this.cue,
    required this.cueEnglish,
    required this.example,
    required this.questionAudio,
    required this.exampleAudio,
  });

  final String question;
  final String meaning;
  final String cue;
  final String cueEnglish;
  final String example;
  final String questionAudio;
  final String exampleAudio;

  factory CallTurn.fromJson(Map<String, dynamic> json) => CallTurn(
        question: json['question'] as String,
        meaning: json['meaning'] as String,
        cue: json['cue'] as String,
        cueEnglish: json['cueEnglish'] as String? ?? json['cue'] as String,
        example: json['example'] as String,
        questionAudio: json['questionAudio'] as String,
        exampleAudio: json['exampleAudio'] as String,
      );
}

class CallScenario {
  const CallScenario({
    required this.id,
    required this.title,
    required this.titleEnglish,
    required this.partner,
    required this.partnerEnglish,
    required this.brief,
    required this.briefEnglish,
    required this.turns,
  });

  final String id;
  final String title;
  final String titleEnglish;
  final String partner;
  final String partnerEnglish;
  final String brief;
  final String briefEnglish;
  final List<CallTurn> turns;

  factory CallScenario.fromJson(Map<String, dynamic> json) => CallScenario(
        id: json['id'] as String,
        title: json['title'] as String,
        titleEnglish: json['titleEnglish'] as String? ?? json['title'] as String,
        partner: json['partner'] as String,
        partnerEnglish:
            json['partnerEnglish'] as String? ?? json['partner'] as String,
        brief: json['brief'] as String,
        briefEnglish: json['briefEnglish'] as String? ?? json['brief'] as String,
        turns: (json['turns'] as List)
            .map((e) => CallTurn.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class DailyWordEntry {
  const DailyWordEntry({
    required this.index,
    required this.word,
    required this.meaning,
    required this.example,
    required this.exampleEnglish,
    required this.theme,
    required this.themeEnglish,
  });

  final int index;
  final String word;
  final String meaning;
  final String example;
  final String exampleEnglish;
  final String theme;
  final String themeEnglish;

  factory DailyWordEntry.fromJson(Map<String, dynamic> json) => DailyWordEntry(
        index: json['index'] as int,
        word: json['word'] as String,
        meaning: json['meaning'] as String,
        example: json['example'] as String,
        exampleEnglish: json['exampleEnglish'] as String,
        theme: json['theme'] as String,
        themeEnglish: json['themeEnglish'] as String? ?? json['theme'] as String,
      );
}

class DailyWordTheme {
  const DailyWordTheme({required this.ko, required this.en});

  final String ko;
  final String en;

  factory DailyWordTheme.fromJson(Map<String, dynamic> json) => DailyWordTheme(
        ko: json['ko'] as String,
        en: json['en'] as String,
      );
}

class DailyWordDeck {
  const DailyWordDeck({
    required this.legacyCount,
    required this.expandedStartDate,
    required this.themes,
    required this.words,
  });

  final int legacyCount;
  final String expandedStartDate;
  final List<DailyWordTheme> themes;
  final List<DailyWordEntry> words;

  factory DailyWordDeck.fromJson(Map<String, dynamic> json) => DailyWordDeck(
        legacyCount: json['legacyCount'] as int? ?? 70,
        expandedStartDate: json['expandedStartDate'] as String? ?? '2026-11-26',
        themes: (json['themes'] as List)
            .map((e) => DailyWordTheme.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
        words: (json['words'] as List)
            .map((e) => DailyWordEntry.fromJson(Map<String, dynamic>.from(e as Map)))
            .toList(),
      );
}

class GuideTopicSummary {
  const GuideTopicSummary({
    required this.id,
    required this.title,
    required this.titleEnglish,
    required this.subtitle,
    required this.subtitleEnglish,
    required this.tag,
    required this.tagEnglish,
  });

  final String id;
  final String title;
  final String titleEnglish;
  final String subtitle;
  final String subtitleEnglish;
  final String tag;
  final String tagEnglish;

  factory GuideTopicSummary.fromJson(Map<String, dynamic> json) =>
      GuideTopicSummary(
        id: json['id'] as String,
        title: json['title'] as String,
        titleEnglish: json['titleEnglish'] as String,
        subtitle: json['subtitle'] as String,
        subtitleEnglish: json['subtitleEnglish'] as String,
        tag: json['tag'] as String,
        tagEnglish: json['tagEnglish'] as String,
      );
}

class PracticeAttempt {
  const PracticeAttempt({
    required this.id,
    required this.lessonId,
    required this.taskId,
    required this.type,
    required this.answerSummary,
    required this.feedbackSummary,
    required this.createdAtIso,
    this.score,
  });

  final String id;
  final String lessonId;
  final String taskId;
  final String type; // 'dictation' | 'writing'
  final String answerSummary;
  final String feedbackSummary;
  final String createdAtIso;
  final int? score;

  Map<String, dynamic> toJson() => {
        'id': id,
        'lessonId': lessonId,
        'taskId': taskId,
        'type': type,
        'answerSummary': answerSummary,
        'feedbackSummary': feedbackSummary,
        'createdAtIso': createdAtIso,
        'score': score,
      };

  factory PracticeAttempt.fromJson(Map<String, dynamic> json) => PracticeAttempt(
        id: json['id'] as String,
        lessonId: json['lessonId'] as String,
        taskId: json['taskId'] as String,
        type: json['type'] as String,
        answerSummary: json['answerSummary'] as String,
        feedbackSummary: json['feedbackSummary'] as String,
        createdAtIso: json['createdAtIso'] as String,
        score: json['score'] as int?,
      );
}

class LessonProgressRecord {
  const LessonProgressRecord({
    required this.lessonId,
    required this.score,
    required this.completedAtIso,
  });

  final int lessonId;
  final int score;
  final String completedAtIso;

  Map<String, dynamic> toJson() => {
        'lessonId': lessonId,
        'score': score,
        'completedAtIso': completedAtIso,
      };

  factory LessonProgressRecord.fromJson(Map<String, dynamic> json) =>
      LessonProgressRecord(
        lessonId: json['lessonId'] as int,
        score: json['score'] as int,
        completedAtIso: json['completedAtIso'] as String,
      );
}

class RecentStudyItem {
  const RecentStudyItem({
    required this.kind, // 'course' | 'lesson' | 'scenario' | 'guide'
    required this.id,
    required this.progress,
    required this.updatedAtIso,
  });

  final String kind;
  final String id;
  final double progress;
  final String updatedAtIso;

  Map<String, dynamic> toJson() => {
        'kind': kind,
        'id': id,
        'progress': progress,
        'updatedAtIso': updatedAtIso,
      };

  factory RecentStudyItem.fromJson(Map<String, dynamic> json) => RecentStudyItem(
        kind: json['kind'] as String,
        id: json['id'] as String,
        progress: (json['progress'] as num).toDouble(),
        updatedAtIso: json['updatedAtIso'] as String,
      );
}

class AppCatalog {
  const AppCatalog({
    required this.courses,
    required this.lessons,
    required this.scenarios,
    required this.dailyWordDeck,
    required this.guidesRaw,
    required this.guideTopics,
  });

  final List<Course> courses;
  final List<VideoLesson> lessons;
  final List<CallScenario> scenarios;
  final DailyWordDeck dailyWordDeck;
  final Map<String, dynamic> guidesRaw;
  final List<GuideTopicSummary> guideTopics;
}
