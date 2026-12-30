import 'package:audioplayers/audioplayers.dart';

abstract class AudioPlaybackService {
  Future<bool> playAsset(String assetRelativePath);
  Future<void> stop();
  void dispose();
}

class BundledAudioService implements AudioPlaybackService {
  AudioPlayer? _player;

  AudioPlayer _ensurePlayer() {
    return _player ??= AudioPlayer();
  }

  @override
  Future<bool> playAsset(String assetRelativePath) async {
    try {
      final cleanPath = assetRelativePath.startsWith('assets/')
          ? assetRelativePath.substring('assets/'.length)
          : assetRelativePath;
      final player = _ensurePlayer();
      await player.stop();
      await player.play(AssetSource(cleanPath));
      return true;
    } catch (_) {
      return false;
    }
  }

  @override
  Future<void> stop() async {
    try {
      await _player?.stop();
    } catch (_) {}
  }

  @override
  void dispose() {
    try {
      _player?.dispose();
    } catch (_) {}
    _player = null;
  }
}
