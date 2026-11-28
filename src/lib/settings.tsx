import "expo-sqlite/localStorage/install";
import { createContext, useContext, useState, type ReactNode } from "react";

type Settings = {
  allowSameDayEdits: boolean;
  setAllowSameDayEdits: (value: boolean) => void;
};

const SettingsContext = createContext<Settings | null>(null);

const SAME_DAY_EDITS_KEY = "settings.allowSameDayEdits";

function readBoolean(key: string, fallback: boolean): boolean {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : stored === "true";
  } catch {
    return fallback;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [allowSameDayEdits, setAllowSameDayEditsState] = useState(() =>
    readBoolean(SAME_DAY_EDITS_KEY, false),
  );

  function setAllowSameDayEdits(value: boolean) {
    setAllowSameDayEditsState(value);
    localStorage.setItem(SAME_DAY_EDITS_KEY, String(value));
  }

  return (
    <SettingsContext.Provider value={{ allowSameDayEdits, setAllowSameDayEdits }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): Settings {
  return useContext(SettingsContext)!;
}
