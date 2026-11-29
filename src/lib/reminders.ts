import * as Notifications from "expo-notifications";
import { AndroidImportance, IosAuthorizationStatus } from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";
import { useUserId } from "./auth";
import { getEntry } from "./entries";
import { useSettings } from "./settings";
import { addDays, formatHour, getAppDay } from "./time";

export const REMINDERS_SUPPORTED = process.env.EXPO_OS !== "web";

const CHANNEL_ID = "reflection-reminders";
const DAYS_AHEAD = 14;

if (REMINDERS_SUPPORTED) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (process.env.EXPO_OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Reflection reminders",
    importance: AndroidImportance.DEFAULT,
  });
}

function isGranted(status: Notifications.NotificationPermissionsStatus): boolean {
  return (
    status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL
  );
}

export async function requestReminderPermission(): Promise<boolean> {
  if (!REMINDERS_SUPPORTED) return false;
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (isGranted(current)) return true;
  if (!current.canAskAgain) return false;
  return isGranted(await Notifications.requestPermissionsAsync());
}

function reminderTime(day: string, dayEndHour: number): Date {
  const [year, month, date] = addDays(day, 1).split("-").map(Number);
  return new Date(year, month - 1, date, dayEndHour - 1);
}

type ReminderOptions = {
  enabled: boolean;
  dayEndHour: number;
  userId: string | null;
};

let queue: Promise<void> = Promise.resolve();

export function syncReminders(options: ReminderOptions): Promise<void> {
  queue = queue
    .then(() => scheduleReminders(options))
    .catch((e: Error) => console.warn("Couldn't schedule reminders:", e.message));
  return queue;
}

async function scheduleReminders({ enabled, dayEndHour, userId }: ReminderOptions) {
  if (!REMINDERS_SUPPORTED) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled || !isGranted(await Notifications.getPermissionsAsync())) return;
  await ensureChannel();

  const now = new Date();
  const today = getAppDay(now, dayEndHour);

  const reflectedToday = userId
    ? await getEntry(today).then(
        (entry) => entry?.satisfied != null,
        () => false
      )
    : false;

  for (let i = 0; i < DAYS_AHEAD; i++) {
    if (i === 0 && reflectedToday) continue;
    const date = reminderTime(addDays(today, i), dayEndHour);
    if (date <= now) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "1 hour left to reflect",
        body: `Your reflection period ends at ${formatHour(dayEndHour)}. Take a minute to look back on today.`,
        data: { url: "/" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: CHANNEL_ID,
      },
    });
  }
}

export function useReminders() {
  const { reminderEnabled, dayEndHour } = useSettings();
  const userId = useUserId();

  useEffect(() => {
    const options = { enabled: reminderEnabled, dayEndHour, userId };
    syncReminders(options);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") syncReminders(options);
    });
    return () => subscription.remove();
  }, [reminderEnabled, dayEndHour, userId]);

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
