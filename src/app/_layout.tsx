import { AuthProvider } from "@/lib/auth";
import { SettingsProvider } from "@/lib/settings";
import { NativeTabs } from "expo-router/native-tabs";

export default function RootLayout() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <NativeTabs tintColor="#2f6fde">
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
            <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} md="settings" />
          </NativeTabs.Trigger>
        </NativeTabs>
      </SettingsProvider>
    </AuthProvider>
  );
}
