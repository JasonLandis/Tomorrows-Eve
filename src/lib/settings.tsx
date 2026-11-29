import "expo-sqlite/localStorage/install";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Appearance } from "react-native";

export type AppearanceSetting = "system" | "light" | "dark";

type Settings = {
  appearance: AppearanceSetting;
  setAppearance: (appearance: AppearanceSetting) => void;
  reflectionStartHour: number;
  setReflectionStartHour: (hour: number) => void;
  dayEndHour: number;
  setDayEndHour: (hour: number) => void;
  reminderEnabled: boolean;
  setReminderEnabled: (enabled: boolean) => void;
  resetToDefaults: () => void;
};

const APPEARANCE_KEY = "settings.appearance";
const REFLECTION_START_KEY = "settings.reflectionStartHour";
const DAY_END_KEY = "settings.dayEndHour";
const REMINDER_KEY = "settings.reminderEnabled";

const DEFAULTS = {
  appearance: "system" as AppearanceSetting,
  reflectionStartHour: 21, // 9 PM
  dayEndHour: 0, // Midnight
  reminderEnabled: false,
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

function readAppearance(): AppearanceSetting {
  try {
    const stored = localStorage.getItem(APPEARANCE_KEY);
    return stored === "light" || stored === "dark" || stored === "system"
      ? stored
      : DEFAULTS.appearance;
  } catch {
    return DEFAULTS.appearance;
  }
}

function readBoolean(key: string, fallback: boolean): boolean {
  try {
    const stored = localStorage.getItem(key);
    return stored === "true" ? true : stored === "false" ? false : fallback;
  } catch {
    return fallback;
  }
}

function applyNativeAppearance(appearance: AppearanceSetting) {
  if (process.env.EXPO_OS === "web") return;
  Appearance.setColorScheme(appearance === "system" ? "auto" : appearance);
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearanceState] = useState(() => {
    const stored = readAppearance();
    applyNativeAppearance(stored);
    return stored;
  });
  const [reflectionStartHour, setReflectionStartHourState] = useState(() =>
    readHour(REFLECTION_START_KEY, DEFAULTS.reflectionStartHour)
  );
  const [dayEndHour, setDayEndHourState] = useState(() =>
    readHour(DAY_END_KEY, DEFAULTS.dayEndHour)
  );
  const [reminderEnabled, setReminderEnabledState] = useState(() =>
    readBoolean(REMINDER_KEY, DEFAULTS.reminderEnabled)
  );

  function resetToDefaults() {
    setAppearanceState(DEFAULTS.appearance);
    applyNativeAppearance(DEFAULTS.appearance);
    setReflectionStartHourState(DEFAULTS.reflectionStartHour);
    setDayEndHourState(DEFAULTS.dayEndHour);
    setReminderEnabledState(DEFAULTS.reminderEnabled);

    localStorage.removeItem(APPEARANCE_KEY);
    localStorage.removeItem(DAY_END_KEY);
    localStorage.removeItem(REFLECTION_START_KEY);
    localStorage.removeItem(REMINDER_KEY);
  }

  function setAppearance(value: AppearanceSetting) {
    setAppearanceState(value);
    applyNativeAppearance(value);
    localStorage.setItem(APPEARANCE_KEY, value);
  }

  function setReflectionStartHour(hour: number) {
    setReflectionStartHourState(hour);
    localStorage.setItem(REFLECTION_START_KEY, String(hour));
  }

  function setDayEndHour(hour: number) {
    setDayEndHourState(hour);
    localStorage.setItem(DAY_END_KEY, String(hour));
  }

  function setReminderEnabled(enabled: boolean) {
    setReminderEnabledState(enabled);
    localStorage.setItem(REMINDER_KEY, String(enabled));
  }

  return (
    <SettingsContext.Provider
      value={{
        appearance,
        setAppearance,
        reflectionStartHour,
        setReflectionStartHour,
        dayEndHour,
        setDayEndHour,
        reminderEnabled,
        setReminderEnabled,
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
