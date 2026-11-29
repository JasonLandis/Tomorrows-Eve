import { DarkTheme, DefaultTheme } from "expo-router";
import { StyleSheet, useColorScheme } from "react-native";

// ---------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------

/** Semantic colors. Reference these by role, never by raw hex in components. */
export type ThemeColors = {
  /** Screen background. */
  background: string;
  /** Raised surfaces on top of the background: list rows, cards. */
  surface: string;
  /** Navigation headers and tab bars. */
  card: string;
  /** Primary text. */
  text: string;
  /** Body text that should sit one step below primary (e.g. reflection text). */
  textSecondary: string;
  /** Labels, hints, dates, placeholders. */
  textMuted: string;
  /** Hairlines, input outlines, unselected button outlines. */
  border: string;
  /** Brand/accent color: buttons, links, selected states, tab tint. */
  primary: string;
  /** Text/icons drawn on top of `primary`. */
  onPrimary: string;
  /** Errors and destructive actions. */
  danger: string;
};

const lightColors: ThemeColors = {
  background: "#ffffff",
  surface: "#f2f2f2",
  card: "#ffffff",
  text: "#111111",
  textSecondary: "#555555",
  textMuted: "#888888",
  border: "#cccccc",
  primary: "#2f6fde",
  onPrimary: "#ffffff",
  danger: "#c0392b",
};

const darkColors: ThemeColors = {
  background: "#000000",
  surface: "#1c1c1e",
  card: "#121212",
  text: "#f2f2f2",
  textSecondary: "#b4b4b8",
  textMuted: "#8e8e93",
  border: "#3a3a3c",
  primary: "#4a84f0",
  onPrimary: "#ffffff",
  danger: "#ff6b5e",
};

/** Spacing scale for padding, margins and gaps. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  md: 12,
  full: 999,
} as const;

/** Font sizes, roughly following iOS text styles. */
export const fontSize = {
  caption: 12,
  footnote: 13,
  subhead: 14,
  body: 16,
  headline: 17,
  title: 20,
  largeTitle: 24,
} as const;

export type Theme = {
  dark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
};

const themes: Record<"light" | "dark", Theme> = {
  light: { dark: false, colors: lightColors, spacing, radius, fontSize },
  dark: { dark: true, colors: darkColors, spacing, radius, fontSize },
};

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/** Whatever `StyleSheet.create` accepts (RN 0.88 no longer exports `NamedStyles`). */
type StyleSheetInput = Parameters<typeof StyleSheet.create>[0];

/**
 * The active theme, following the device's light/dark setting.
 * Re-renders the component when the user switches modes.
 */
export function useAppTheme(): Theme {
  return useColorScheme() === "dark" ? themes.dark : themes.light;
}

/**
 * Defines a component's styles in terms of the theme.
 *
 * Both variants are built once with `StyleSheet.create` when the module loads; the
 * returned hook just picks the one matching the current color scheme, so there is no
 * per-render cost.
 *
 * @example
 * const useStyles = createThemedStyles((t) => ({
 *   title: { color: t.colors.text, fontSize: t.fontSize.headline },
 * }));
 *
 * function Title() {
 *   const styles = useStyles();
 *   return <Text style={styles.title}>Hi</Text>;
 * }
 */
export function createThemedStyles<S extends StyleSheetInput>(
  factory: (theme: Theme) => S
): () => Readonly<S> {
  const sheets = {
    light: StyleSheet.create(factory(themes.light)),
    dark: StyleSheet.create(factory(themes.dark)),
  };
  return function useStyles() {
    return useAppTheme().dark ? sheets.dark : sheets.light;
  };
}

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

/** React Navigation themes (headers, screen backgrounds) built from the tokens above. */
export const navigationThemes = {
  light: {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: lightColors.primary,
      background: lightColors.background,
      card: lightColors.card,
      text: lightColors.text,
      border: lightColors.border,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: darkColors.primary,
      background: darkColors.background,
      card: darkColors.card,
      text: darkColors.text,
      border: darkColors.border,
    },
  },
};
