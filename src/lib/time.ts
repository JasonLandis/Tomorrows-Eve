import { useEffect, useState } from "react";
import { AppState } from "react-native";

// Hours are 0–23 everywhere: 0 is midnight, 12 is noon.

export function formatHour(hour: number): string {
  if (hour === 0) return "Midnight";
  if (hour === 12) return "Noon";
  const suffix = hour < 12 ? "AM" : "PM";
  return `${hour % 12} ${suffix}`;
}

// This function assumes that start and end will never be equal
export function isHourInWindow(hour: number, start: number, end: number): boolean {
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

// Gets the user's app day based on their settings reset hour
export function getAppDay(now: Date, dayEndHour: number): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < dayEndHour) {
    date.setDate(date.getDate() - 1);
  }
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// "2026-11-28" → "Saturday, November 28"
export function formatDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

// The current time, refreshes every 60 seconds and when the app re-enters the foreground
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const update = () => setNow(new Date());
    const interval = setInterval(update, 60_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") update();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  return now;
}
