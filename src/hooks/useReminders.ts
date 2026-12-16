import { syncReminders } from "@/lib/reminders";
import { useSettings } from "@/providers/SettingsProvider";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";

export function useReminders() {
  const { reminderEnabled, reflectionEndHour } = useSettings();

  useEffect(() => {
    const options = { enabled: reminderEnabled, reflectionEndHour };
    syncReminders(options);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") syncReminders(options);
    });
    return () => subscription.remove();
  }, [reminderEnabled, reflectionEndHour]);

  useEffect(() => {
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
