import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'models/study_models.dart';
import 'screens/app_shell.dart';
import 'services/audio_service.dart';
import 'services/content_repository.dart';
import 'services/study_store.dart';
import 'theme/klingo_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const KLingoApp());
}

class KLingoApp extends StatefulWidget {
  const KLingoApp({
    super.key,
    this.repository,
    this.store,
    this.audioService,
    this.initialCatalog,
  });

  final ContentRepository? repository;
  final StudyStore? store;
  final AudioPlaybackService? audioService;
  final AppCatalog? initialCatalog;

  @override
  State<KLingoApp> createState() => _KLingoAppState();
}

class _KLingoAppState extends State<KLingoApp> {
  Future<({AppCatalog catalog, StudyStore store})>? _bootFuture;
  late final AudioPlaybackService _audioService;

  @override
  void initState() {
    super.initState();
    _audioService = widget.audioService ?? BundledAudioService();
    if (widget.initialCatalog == null || widget.store == null) {
      _bootFuture = _boot();
    }
  }

  Future<({AppCatalog catalog, StudyStore store})> _boot() async {
    final repo = widget.repository ?? ContentRepository();
    final catalogFuture = widget.initialCatalog != null
        ? Future.value(widget.initialCatalog!)
        : repo.loadCatalog();
    final store =
        widget.store ?? StudyStore(await SharedPreferences.getInstance());
    final catalog = await catalogFuture;
    return (catalog: catalog, store: store);
  }

  @override
  Widget build(BuildContext context) {
    if (widget.initialCatalog != null && widget.store != null) {
      return MaterialApp(
        title: 'K-Lingo',
        debugShowCheckedModeBanner: false,
        theme: buildKLingoTheme(),
        home: AppShell(
          catalog: widget.initialCatalog!,
          store: widget.store!,
          audioService: _audioService,
        ),
      );
    }

    return MaterialApp(
      title: 'K-Lingo',
      debugShowCheckedModeBanner: false,
      theme: buildKLingoTheme(),
      home: FutureBuilder<({AppCatalog catalog, StudyStore store})>(
        future: _bootFuture,
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            return Scaffold(
              body: Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    '학습 데이터를 불러오지 못했어요.\n${snapshot.error}',
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: KLingoColors.accentCoral),
                  ),
                ),
              ),
            );
          }
          if (!snapshot.hasData) {
            return const Scaffold(
              body: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(color: KLingoColors.accentRed),
                    SizedBox(height: 16),
                    Text(
                      'K-LINGO',
                      style: TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 2,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }
          return AppShell(
            catalog: snapshot.data!.catalog,
            store: snapshot.data!.store,
            audioService: _audioService,
          );
        },
      ),
    );
  }
}
