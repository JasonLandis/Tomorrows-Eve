import { useEffect, useState } from "react";
import { AppState } from "react-native";

// Hours are 0–23 everywhere: 0 is midnight, 12 is noon.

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

// Gets the user's app day based on their setting's reset hour, like "2026-11-28"
export function getAppDay(now: Date, dayEndHour: number): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < dayEndHour) {
    date.setDate(date.getDate() - 1);
  }
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// addDays("2026-11-28", 1) → "2026-11-29"
export function addDays(day: string, amount: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const d = new Date(year, month - 1, date + amount);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dd}`;
}

// daysBetween("2026-11-25", "2026-11-28") → 3
export function daysBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

// "2026-11-28" → "November 28th, 2026"
export function formatLongDate(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  const monthName = new Date(year, month - 1, date).toLocaleDateString("en-US", { month: "long" });
  return `${monthName} ${date}${ordinalSuffix(date)}, ${year}`;
}

function ordinalSuffix(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  switch (n % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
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
