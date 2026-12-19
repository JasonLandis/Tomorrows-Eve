import { syncReminders } from "@/lib/reminders";
import { useSettings } from "@/providers/SettingsProvider";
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
}
