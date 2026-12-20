import { DarkTheme, DefaultTheme } from "expo-router";

export type ThemeColors = {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  onPrimary: string;
  danger: string;
};

const lightColors: ThemeColors = {
  background: "#f2f2f7",
  surface: "#ffffff",
  text: "#111111",
  textMuted: "#5e5e63",
  border: "#c6c6c8",
  primary: "#2e7d32",
  onPrimary: "#ffffff",
  danger: "#9c1f18",
};

const darkColors: ThemeColors = {
  background: "#1c1c1e",
  surface: "#2c2c2e",
  text: "#f2f2f2",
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

export type Theme = {
  dark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
};

export const themes: Record<"light" | "dark", Theme> = {
  light: { dark: false, colors: lightColors, spacing, radius, fontSize },
  dark: { dark: true, colors: darkColors, spacing, radius, fontSize },
};

export const navigationThemes = {
  light: {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: lightColors.primary,
      background: lightColors.background,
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
      text: darkColors.text,
      border: darkColors.border,
    },
  },
};
