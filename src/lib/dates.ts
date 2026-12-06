// Hours are 0–23 everywhere: 0 is midnight, 12 is noon.
// Days are "YYYY-MM-DD" strings in the device's local time zone, like "2026-11-28".

const MS_PER_DAY = 86_400_000;

// new Date(2026, 10, 28, 15, 30) → "2026-11-28"
export function toDayString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// "2026-11-28" → Converts a date string to a local Date object with a time set to midnight (the start of the day)
export function parseDay(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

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

// The user's app day, which ends at their reflectionEndHour setting instead of midnight
export function getAppDay(now: Date, reflectionEndHour: number): string {
  const today = toDayString(now);
  return now.getHours() < reflectionEndHour ? addDays(today, -1) : today;
}

// addDays("2026-11-28", 1) → "2026-11-29"
export function addDays(day: string, amount: number): string {
  const date = parseDay(day);
  date.setDate(date.getDate() + amount);
  return toDayString(date);
}

// daysBetween("2026-11-25", "2026-11-28") → 3
export function daysBetween(from: string, to: string): number {
  // Rounding absorbs the 23- or 25-hour days around daylight saving changes.
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / MS_PER_DAY);
}

// "2026-11-28" → "November 28th, 2026"
export function formatLongDate(day: string): string {
  const date = parseDay(day);
  const monthName = date.toLocaleDateString("en-US", { month: "long" });
  return `${monthName} ${date.getDate()}${ordinalSuffix(date.getDate())}, ${date.getFullYear()}`;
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
