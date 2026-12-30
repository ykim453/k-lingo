import 'package:flutter/material.dart';

class KLingoColors {
  static const Color background = Color(0xFF0D0E12);
  static const Color surface = Color(0xFF181A22);
  static const Color surfaceElevated = Color(0xFF222531);
  static const Color surfaceBorder = Color(0xFF2D3140);
  static const Color accentRed = Color(0xFFE50914);
  static const Color accentCoral = Color(0xFFFF4D57);
  static const Color accentGold = Color(0xFFF5B74F);
  static const Color accentMint = Color(0xFF4AD295);
  static const Color accentBlue = Color(0xFF5FA8FF);
  static const Color textPrimary = Color(0xFFF5F7FA);
  static const Color textSecondary = Color(0xFFA8B0C2);
  static const Color textMuted = Color(0xFF778096);
}

ThemeData buildKLingoTheme() {
  const colorScheme = ColorScheme.dark(
    primary: KLingoColors.accentRed,
    onPrimary: Colors.white,
    secondary: KLingoColors.accentGold,
    onSecondary: Color(0xFF121318),
    tertiary: KLingoColors.accentMint,
    surface: KLingoColors.surface,
    onSurface: KLingoColors.textPrimary,
    error: Color(0xFFFF6B6B),
    onError: Colors.white,
    outline: KLingoColors.surfaceBorder,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: KLingoColors.background,
    canvasColor: KLingoColors.background,
    appBarTheme: const AppBarTheme(
      backgroundColor: KLingoColors.background,
      foregroundColor: KLingoColors.textPrimary,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(
        color: KLingoColors.textPrimary,
        fontSize: 20,
        fontWeight: FontWeight.w800,
        letterSpacing: -0.3,
      ),
    ),
    cardTheme: CardThemeData(
      color: KLingoColors.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: KLingoColors.surfaceBorder, width: 1),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: const Color(0xFF111319),
      indicatorColor: KLingoColors.accentRed.withValues(alpha: 0.2),
      surfaceTintColor: Colors.transparent,
      height: 68,
      labelTextStyle: WidgetStateProperty.resolveWith((states) {
        final selected = states.contains(WidgetState.selected);
        return TextStyle(
          fontSize: 11,
          fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
          color: selected ? KLingoColors.textPrimary : KLingoColors.textMuted,
        );
      }),
      iconTheme: WidgetStateProperty.resolveWith((states) {
        final selected = states.contains(WidgetState.selected);
        return IconThemeData(
          size: 22,
          color: selected ? KLingoColors.accentRed : KLingoColors.textMuted,
        );
      }),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: KLingoColors.accentRed,
        foregroundColor: Colors.white,
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
        textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: KLingoColors.textPrimary,
        side: const BorderSide(color: KLingoColors.surfaceBorder),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      ),
    ),
    chipTheme: ChipThemeData(
      backgroundColor: KLingoColors.surfaceElevated,
      selectedColor: KLingoColors.accentRed,
      labelStyle: const TextStyle(color: KLingoColors.textPrimary, fontSize: 13),
      side: const BorderSide(color: KLingoColors.surfaceBorder),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: KLingoColors.surfaceElevated,
      hintStyle: const TextStyle(color: KLingoColors.textMuted),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: KLingoColors.surfaceBorder),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: KLingoColors.surfaceBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: KLingoColors.accentRed, width: 1.5),
      ),
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: KLingoColors.surfaceElevated,
      contentTextStyle: const TextStyle(color: KLingoColors.textPrimary),
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
    dividerTheme: const DividerThemeData(
      color: KLingoColors.surfaceBorder,
      thickness: 1,
    ),
  );
}
