import { themes, type Theme } from "@/lib/theme";
import { useSettings } from "@/providers/SettingsProvider";
import { StyleSheet, useColorScheme } from "react-native";

type StyleSheetInput = Parameters<typeof StyleSheet.create>[0];

export function useAppTheme(): Theme {
  const { appearance } = useSettings();
  const systemScheme = useColorScheme();
  const scheme = appearance === "system" ? systemScheme : appearance;
  return scheme === "dark" ? themes.dark : themes.light;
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
