import { DarkTheme, DefaultTheme } from "expo-router";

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
  background: "#c6c6cc",
  surface: "#b8b8bf",
  card: "#c6c6cc",
  text: "#111111",
  textSecondary: "#3a3a3f",
  textMuted: "#4a4a50",
  border: "#8e8e96",
  primary: "#2e7d32",
  onPrimary: "#ffffff",
  danger: "#9c1f18",
};

const darkColors: ThemeColors = {
  background: "#1c1c1e",
  surface: "#2c2c2e",
  card: "#1c1c1e",
  text: "#f2f2f2",
  textSecondary: "#b4b4b8",
  textMuted: "#8e8e93",
  border: "#48484a",
  primary: "#5cc06a",
  onPrimary: "#0a1f0d",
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

// Spread into a screen's content container so it becomes a centered column on wide
// screens (desktop web, iPad). Phones are narrower than maxWidth, so it has no effect there.
export const readableWidth = {
  width: "100%",
  maxWidth: 640,
  alignSelf: "center",
} as const;

export type Theme = {
  dark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
  readableWidth: typeof readableWidth;
};

export const themes: Record<"light" | "dark", Theme> = {
  light: { dark: false, colors: lightColors, spacing, radius, fontSize, readableWidth },
  dark: { dark: true, colors: darkColors, spacing, radius, fontSize, readableWidth },
};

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
