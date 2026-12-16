import "expo-sqlite/localStorage/install";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { Appearance } from "react-native";

export type AppearanceSetting = "system" | "light" | "dark";

type Settings = {
  appearance: AppearanceSetting;
  setAppearance: (appearance: AppearanceSetting) => void;
  reflectionStartHour: number;
  setReflectionStartHour: (hour: number) => void;
  reflectionEndHour: number;
  setReflectionEndHour: (hour: number) => void;
  reminderEnabled: boolean;
  setReminderEnabled: (enabled: boolean) => void;
  resetToDefaults: () => void;
};

// The latest reflection end hour a user can set is 6 AM
export const MAX_REFLECTION_END_HOUR = 6;

const DEFAULTS: {
  appearance: AppearanceSetting;
  reflectionStartHour: number;
  reflectionEndHour: number;
  reminderEnabled: boolean;
} = {
  appearance: "system",
  reflectionStartHour: 21, // 9 PM
  reflectionEndHour: 0, // Midnight
  reminderEnabled: false,
};

const SettingsContext = createContext<Settings | null>(null);

function parseAppearance(stored: string): AppearanceSetting | undefined {
  return stored === "system" || stored === "light" || stored === "dark" ? stored : undefined;
}

function parseHour(stored: string): number | undefined {
  const hour = Number(stored);
  return Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : undefined;
}

function parseBoolean(stored: string): boolean | undefined {
  return stored === "true" ? true : stored === "false" ? false : undefined;
}

function usePersistedState<T extends string | number | boolean>(
  key: string,
  defaultValue: T,
  parse: (stored: string) => T | undefined
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key);
      return (stored === null ? undefined : parse(stored)) ?? defaultValue;
    } catch {
      return defaultValue;
    }
  });

  const set = useCallback(
    (next: T) => {
      setValue(next);
      localStorage.setItem(key, String(next));
    },
    [key]
  );

  const reset = useCallback(() => {
    setValue(defaultValue);
    localStorage.removeItem(key);
  }, [key, defaultValue]);

  return [value, set, reset] as const;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance, resetAppearance] = usePersistedState(
    "settings.appearance",
    DEFAULTS.appearance,
    parseAppearance
  );
  const [reflectionStartHour, setReflectionStartHour, resetReflectionStartHour] =
    usePersistedState(
      "settings.reflectionStartHour",
      DEFAULTS.reflectionStartHour,
      parseHour
    );
  const [reflectionEndHour, setReflectionEndHour, resetReflectionEndHour] = usePersistedState(
    "settings.reflectionEndHour",
    DEFAULTS.reflectionEndHour,
    parseHour
  );
  const [reminderEnabled, setReminderEnabled, resetReminderEnabled] = usePersistedState(
    "settings.reminderEnabled",
    DEFAULTS.reminderEnabled,
    parseBoolean
  );

  useLayoutEffect(() => {
    Appearance.setColorScheme(appearance === "system" ? "auto" : appearance);
  }, [appearance]);

  function resetToDefaults() {
    resetAppearance();
    resetReflectionStartHour();
    resetReflectionEndHour();
    resetReminderEnabled();
  }

  return (
    <SettingsContext.Provider
      value={{
        appearance,
        setAppearance,
        reflectionStartHour,
        setReflectionStartHour,
        reflectionEndHour,
        setReflectionEndHour,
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
