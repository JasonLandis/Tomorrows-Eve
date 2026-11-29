import { DarkTheme, DefaultTheme } from "expo-router";
import { StyleSheet, useColorScheme } from "react-native";

export type ThemeColors = {
  background: string; // Screen background
  surface: string; // Raised surfaces on top of the background: list rows, cards
  card: string; // Navigation headers and tab bars
  text: string; // Primary text
  textSecondary: string; // Body text that should sit one step below primary
  textMuted: string; // Labels, hints, dates, placeholders
  border: string; // Hairlines, input outlines, unselected button outlines
  primary: string; // Brand/accent color: buttons, links, selected states, tab tint
  onPrimary: string; // Text/icons drawn on top of `primary`
  danger: string; // Errors and destructive actions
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

type StyleSheetInput = Parameters<typeof StyleSheet.create>[0];

export function useAppTheme(): Theme {
  return useColorScheme() === "dark" ? themes.dark : themes.light;
}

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
