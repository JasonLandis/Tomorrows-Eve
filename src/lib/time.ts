import { useEffect, useState } from "react";
import { AppState } from "react-native";

// Hours are 0–23 everywhere: 0 is midnight, 12 is noon, 21 is 9 PM.

export function formatHour(hour: number): string {
  if (hour === 0) return "Midnight";
  if (hour === 12) return "Noon";
  const suffix = hour < 12 ? "AM" : "PM";
  return `${hour % 12} ${suffix}`;
}

export function isHourInWindow(hour: number, start: number, end: number): boolean {
  if (start === end) return true;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

export function useCurrentHour(): number {
  const [hour, setHour] = useState(() => new Date().getHours());

  useEffect(() => {
    const update = () => setHour(new Date().getHours());
    const interval = setInterval(update, 60_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") update();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  return hour;
}
