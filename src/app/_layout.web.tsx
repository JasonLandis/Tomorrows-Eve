import { createThemedStyles, useAppTheme } from "@/hooks/useAppTheme";
import { navigationThemes, readableWidth } from "@/lib/theme";
import { AuthProvider } from "@/providers/AuthProvider";
import { SettingsProvider } from "@/providers/SettingsProvider";
import { ThemeProvider } from "expo-router";
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import * as WebBrowser from "expo-web-browser";
import type { ComponentRef, Ref } from "react";
import { Pressable, Text, useWindowDimensions } from "react-native";

// Web replaces the native tab bar (a floating pill on web) with a themed top bar.
// Native platforms use _layout.tsx.

WebBrowser.maybeCompleteAuthSession();

export default function RootLayout() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <ThemedTabs />
      </SettingsProvider>
    </AuthProvider>
  );
}

function ThemedTabs() {
  const theme = useAppTheme();
  const styles = useStyles();
  const { width } = useWindowDimensions();

  // Line the bar's contents up with the centered content column below it.
  const inset = Math.max(0, (width - readableWidth.maxWidth) / 2) + theme.spacing.xl;

  return (
    <ThemeProvider value={theme.dark ? navigationThemes.dark : navigationThemes.light}>
      <Tabs style={styles.root}>
        <TabList style={[styles.bar, { paddingHorizontal: inset }]} role="tablist">
          <Text style={styles.appName} numberOfLines={1}>
            Tomorrow&apos;s Eve
          </Text>
          <TabTrigger name="history" href="/history" asChild>
            <TabButton>History</TabButton>
          </TabTrigger>
          <TabTrigger name="today" href="/" asChild>
            <TabButton>Today</TabButton>
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton>Settings</TabButton>
          </TabTrigger>
        </TabList>
        <TabSlot />
      </Tabs>
    </ThemeProvider>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, "ref"> & {
  ref?: Ref<ComponentRef<typeof Pressable>>;
};

function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      {...props}
      role="tab"
      aria-selected={isFocused}
      style={({ pressed }) => [
        styles.tab,
        isFocused && styles.tabFocused,
        pressed && !isFocused && styles.tabPressed,
      ]}
    >
      <Text style={[styles.tabText, isFocused && styles.tabTextFocused]}>{children}</Text>
    </Pressable>
  );
}

const useStyles = createThemedStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: t.spacing.xs,
    height: 60,
    backgroundColor: t.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
  },
  appName: {
    flex: 1,
    fontSize: t.fontSize.title,
    fontWeight: "700",
    color: t.colors.text,
  },
  tab: {
    paddingVertical: t.spacing.sm,
    paddingHorizontal: t.spacing.lg,
    borderRadius: t.radius.full,
  },
  tabFocused: { backgroundColor: t.colors.primary },
  tabPressed: { opacity: 0.6 },
  tabText: { fontSize: t.fontSize.body, fontWeight: "600", color: t.colors.textMuted },
  tabTextFocused: { color: t.colors.onPrimary },
}));
