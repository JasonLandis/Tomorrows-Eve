import { Stack } from "expo-router";

export default function SettingsLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{ title: "Settings", headerShown: process.env.EXPO_OS !== "web" }}
      />
    </Stack>
  );
}
