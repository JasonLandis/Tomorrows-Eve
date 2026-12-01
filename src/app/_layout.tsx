import { AuthProvider } from "@/providers/AuthProvider";
import { useReminders } from "@/hooks/useReminders";
import { SettingsProvider } from "@/providers/SettingsProvider";
import { useAppTheme } from "@/hooks/useAppTheme";
import { navigationThemes } from "@/lib/theme";
import { ThemeProvider } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";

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
  useReminders();

  return (
    <ThemeProvider value={theme.dark ? navigationThemes.dark : navigationThemes.light}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <NativeTabs tintColor={theme.colors.primary}>
        <NativeTabs.Trigger name="history">
          <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="clock.arrow.circlepath" md="history" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="(today)">
          <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: "gearshape", selected: "gearshape.fill" }}
            md="settings"
          />
        </NativeTabs.Trigger>
      </NativeTabs>
    </ThemeProvider>
  );
}
