import "expo-sqlite/localStorage/install";
import { createContext, useContext, useState, type ReactNode } from "react";

type Settings = {
  reflectionStartHour: number;
  setReflectionStartHour: (hour: number) => void;
  dayEndHour: number;
  setDayEndHour: (hour: number) => void;
  resetToDefaults: () => void;
};

const REFLECTION_START_KEY = "settings.reflectionStartHour";
const DAY_END_KEY = "settings.dayEndHour";

const DEFAULTS = {
  reflectionStartHour: 21, // 9 PM
  dayEndHour: 0, // Midnight
};

export const MAX_DAY_END_HOUR = 6;

const SettingsContext = createContext<Settings | null>(null);

function readHour(key: string, fallback: number): number {
  try {
    const stored = Number(localStorage.getItem(key) ?? NaN);
    return Number.isInteger(stored) && stored >= 0 && stored <= 23 ? stored : fallback;
  } catch {
    return fallback;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [reflectionStartHour, setReflectionStartHourState] = useState(() =>
    readHour(REFLECTION_START_KEY, DEFAULTS.reflectionStartHour)
  );
  const [dayEndHour, setDayEndHourState] = useState(() =>
    readHour(DAY_END_KEY, DEFAULTS.dayEndHour)
  );

  function resetToDefaults() {
    setReflectionStartHourState(DEFAULTS.reflectionStartHour);
    setDayEndHourState(DEFAULTS.dayEndHour);

    localStorage.removeItem(DAY_END_KEY);
    localStorage.removeItem(REFLECTION_START_KEY);
  }

  function setReflectionStartHour(hour: number) {
    setReflectionStartHourState(hour);
    localStorage.setItem(REFLECTION_START_KEY, String(hour));
  }

  function setDayEndHour(hour: number) {
    setDayEndHourState(hour);
    localStorage.setItem(DAY_END_KEY, String(hour));
  }

  return (
    <SettingsContext.Provider
      value={{
        reflectionStartHour,
        setReflectionStartHour,
        dayEndHour,
        setDayEndHour,
        resetToDefaults,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): Settings {
  return useContext(SettingsContext)!;
}
