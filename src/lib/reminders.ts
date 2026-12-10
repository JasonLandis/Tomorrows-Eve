import * as Notifications from "expo-notifications";
import { AndroidImportance, IosAuthorizationStatus } from "expo-notifications";
import { addDays, getAppDay, parseDay } from "./dates";
import { getEntry } from "./entries";

export const REMINDERS_SUPPORTED = process.env.EXPO_OS !== "web";

const CHANNEL_ID = "reflection-reminders"; // The Android channel that each notification belongs to

// Number of days that notifcations can be scheduled in advance. This number is large because it is primarily for 
// users who have not opened the app in an extended period of time so that they will still receive notifications
const DAYS_AHEAD = 14;

if (REMINDERS_SUPPORTED) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

// This method is only for Android devices
// It ensures that a connection is made to the reflection-reminders channel with default importance
// iOS does not have channels and therefore this step is not needed
async function ensureChannel() {
  if (process.env.EXPO_OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Reflection reminders",
    importance: AndroidImportance.DEFAULT,
  });
}

// Verifies that the user has allowed notifcations, or if iOS users have not yet had a chance to allow notifications
// and therefore notifcations can be sent quietly
function isGranted(status: Notifications.NotificationPermissionsStatus): boolean {
  return status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

export async function requestReminderPermission(): Promise<boolean> {
  if (!REMINDERS_SUPPORTED) return false;
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (isGranted(current)) return true;
  if (!current.canAskAgain) return false;
  return isGranted(await Notifications.requestPermissionsAsync());
}

function reminderTime(day: string, reflectionEndHour: number): Date {
  const date = parseDay(addDays(day, 1));
  date.setHours(reflectionEndHour - 1);
  return date;
}

export type ReminderOptions = {
  enabled: boolean;
  reflectionEndHour: number;
  userId: string | null;
};

let queue: Promise<void> = Promise.resolve();

// This function schedules reminders. It runs often while the app is open, primarily when the user opens the app.
export function syncReminders(options: ReminderOptions): Promise<void> {
  queue = queue
    .then(() => scheduleReminders(options))
    .catch((e: Error) => console.warn("Couldn't schedule reminders:", e.message));
  return queue;
}

async function scheduleReminders({ enabled, reflectionEndHour, userId }: ReminderOptions) {
  if (!REMINDERS_SUPPORTED) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled || !isGranted(await Notifications.getPermissionsAsync())) return;
  await ensureChannel();

  const now = new Date();
  const today = getAppDay(now, reflectionEndHour);

  const reflectedToday = userId
    ? await getEntry(today).then(
        (entry) => entry?.satisfied != null,
        () => false
      )
    : false;

  for (let i = 0; i < DAYS_AHEAD; i++) {
    if (i === 0 && reflectedToday) continue;
    const date = reminderTime(addDays(today, i), reflectionEndHour);
    if (date <= now) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "1 hour left to reflect",
        body: 'Take some time to look back on today.',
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
