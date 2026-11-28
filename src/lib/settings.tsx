import "expo-sqlite/localStorage/install";
import { createContext, useContext, useState, type ReactNode } from "react";

type Settings = {
  allowSameDayEdits: boolean;
  setAllowSameDayEdits: (value: boolean) => void;
  reflectionStartHour: number;
  setReflectionStartHour: (hour: number) => void;
  reflectionEndHour: number;
  setReflectionEndHour: (hour: number) => void;
  resetToDefaults: () => void;
};

const DEFAULTS = {
  allowSameDayEdits: false,
  reflectionStartHour: 21, // 9 PM
  reflectionEndHour: 0, // midnight
};

const SettingsContext = createContext<Settings | null>(null);

const SAME_DAY_EDITS_KEY = "settings.allowSameDayEdits";
const REFLECTION_START_KEY = "settings.reflectionStartHour";
const REFLECTION_END_KEY = "settings.reflectionEndHour";

function readBoolean(key: string, fallback: boolean): boolean {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : stored === "true";
  } catch {
    return fallback;
  }
}

function readHour(key: string, fallback: number): number {
  try {
    const stored = Number(localStorage.getItem(key) ?? NaN);
    return Number.isInteger(stored) && stored >= 0 && stored <= 23 ? stored : fallback;
  } catch {
    return fallback;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [allowSameDayEdits, setAllowSameDayEditsState] = useState(() =>
    readBoolean(SAME_DAY_EDITS_KEY, DEFAULTS.allowSameDayEdits),
  );
  const [reflectionStartHour, setReflectionStartHourState] = useState(() =>
    readHour(REFLECTION_START_KEY, DEFAULTS.reflectionStartHour),
  );
  const [reflectionEndHour, setReflectionEndHourState] = useState(() =>
    readHour(REFLECTION_END_KEY, DEFAULTS.reflectionEndHour),
  );

  function resetToDefaults() {
    setAllowSameDayEditsState(DEFAULTS.allowSameDayEdits);
    setReflectionStartHourState(DEFAULTS.reflectionStartHour);
    setReflectionEndHourState(DEFAULTS.reflectionEndHour);
    localStorage.removeItem(SAME_DAY_EDITS_KEY);
    localStorage.removeItem(REFLECTION_START_KEY);
    localStorage.removeItem(REFLECTION_END_KEY);
  }

  function setAllowSameDayEdits(value: boolean) {
    setAllowSameDayEditsState(value);
    localStorage.setItem(SAME_DAY_EDITS_KEY, String(value));
  }

  function setReflectionStartHour(hour: number) {
    setReflectionStartHourState(hour);
    localStorage.setItem(REFLECTION_START_KEY, String(hour));
  }

  function setReflectionEndHour(hour: number) {
    setReflectionEndHourState(hour);
    localStorage.setItem(REFLECTION_END_KEY, String(hour));
  }

  return (
    <SettingsContext.Provider
      value={{
        allowSameDayEdits,
        setAllowSameDayEdits,
        reflectionStartHour,
        setReflectionStartHour,
        reflectionEndHour,
        setReflectionEndHour,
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
