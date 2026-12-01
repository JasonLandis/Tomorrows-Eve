import { REMINDERS_SUPPORTED, syncReminders } from "@/lib/reminders";
import { useUserId } from "@/providers/AuthProvider";
import { useSettings } from "@/providers/SettingsProvider";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";

export function useReminders() {
  const { reminderEnabled, reflectionEndHour } = useSettings();
  const userId = useUserId();

  useEffect(() => {
    const options = { enabled: reminderEnabled, reflectionEndHour, userId };
    syncReminders(options);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") syncReminders(options);
    });
    return () => subscription.remove();
  }, [reminderEnabled, reflectionEndHour, userId]);

  useEffect(() => {
    if (!REMINDERS_SUPPORTED) return;

    function open(response: Notifications.NotificationResponse | null) {
      if (response?.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const url = response.notification.request.content.data?.url;
      if (typeof url === "string") router.navigate(url as "/");
    }

    open(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, []);
}
