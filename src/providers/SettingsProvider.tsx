import {
  getSettings,
  saveSettings,
  type AppearanceSetting,
  type SyncedSettings,
} from "@/lib/settings";
import { useUserId } from "@/providers/AuthProvider";
import "expo-sqlite/localStorage/install";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Appearance, AppState } from "react-native";

export type { AppearanceSetting };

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

const DEFAULT_SYNCED: SyncedSettings = {
  appearance: "system",
  reflectionStartHour: 21, // 9 PM
  reflectionEndHour: 0, // Midnight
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

// Remote sync. Saves run one at a time so they reach Supabase in order. While a save is
// pending or after it fails, UNSYNCED_KEY holds the user id, so the next load pushes this
// device's settings instead of overwriting them with the older copy on the server.
const UNSYNCED_KEY = "settings.unsyncedUserId";

let saveQueue: Promise<void> = Promise.resolve();
let saveCount = 0;

function readUnsyncedUserId(): string | null {
  try {
    return localStorage.getItem(UNSYNCED_KEY);
  } catch {
    return null;
  }
}

function pushSettings(userId: string, settings: SyncedSettings) {
  const save = ++saveCount;
  localStorage.setItem(UNSYNCED_KEY, userId);
  saveQueue = saveQueue
    .then(() => saveSettings(userId, settings))
    .then(() => {
      if (save === saveCount) localStorage.removeItem(UNSYNCED_KEY);
    })
    .catch((e: Error) => console.warn("Couldn't save settings:", e.message));
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const userId = useUserId();

  const [appearance, storeAppearance, resetAppearance] = usePersistedState(
    "settings.appearance",
    DEFAULT_SYNCED.appearance,
    parseAppearance
  );
  const [reflectionStartHour, storeReflectionStartHour, resetReflectionStartHour] =
    usePersistedState(
      "settings.reflectionStartHour",
      DEFAULT_SYNCED.reflectionStartHour,
      parseHour
    );
  const [reflectionEndHour, storeReflectionEndHour, resetReflectionEndHour] = usePersistedState(
    "settings.reflectionEndHour",
    DEFAULT_SYNCED.reflectionEndHour,
    parseHour
  );
  const [reminderEnabled, setReminderEnabled, resetReminderEnabled] = usePersistedState(
    "settings.reminderEnabled",
    false,
    parseBoolean
  );

  const synced: SyncedSettings = { appearance, reflectionStartHour, reflectionEndHour };
  const syncedRef = useRef(synced);
  useEffect(() => {
    syncedRef.current = synced;
  });

  // Bumped on every local change, so a load that started before the change doesn't undo it.
  const editCount = useRef(0);

  const applyRemote = useCallback(
    (remote: SyncedSettings) => {
      storeAppearance(remote.appearance);
      storeReflectionStartHour(remote.reflectionStartHour);
      storeReflectionEndHour(remote.reflectionEndHour);
    },
    [storeAppearance, storeReflectionStartHour, storeReflectionEndHour]
  );

  useEffect(() => {
    if (!userId) return;
    const id = userId;
    let cancelled = false;

    function load() {
      if (readUnsyncedUserId() === id) {
        pushSettings(id, syncedRef.current);
        return;
      }
      const editsAtStart = editCount.current;
      getSettings()
        .then((remote) => {
          if (cancelled || editCount.current !== editsAtStart) return;
          if (remote) applyRemote(remote);
          else pushSettings(id, syncedRef.current);
        })
        .catch((e: Error) => console.warn("Couldn't load settings:", e.message));
    }

    load();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") load();
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [userId, applyRemote]);

  useLayoutEffect(() => {
    if (process.env.EXPO_OS === "web") return;
    Appearance.setColorScheme(appearance === "system" ? "auto" : appearance);
  }, [appearance]);

  function update(changes: Partial<SyncedSettings>) {
    if (changes.appearance !== undefined) storeAppearance(changes.appearance);
    if (changes.reflectionStartHour !== undefined)
      storeReflectionStartHour(changes.reflectionStartHour);
    if (changes.reflectionEndHour !== undefined) storeReflectionEndHour(changes.reflectionEndHour);
    editCount.current++;
    if (userId) pushSettings(userId, { ...synced, ...changes });
  }

  function resetToDefaults() {
    resetAppearance();
    resetReflectionStartHour();
    resetReflectionEndHour();
    resetReminderEnabled();
    editCount.current++;
    if (userId) pushSettings(userId, DEFAULT_SYNCED);
  }

  return (
    <SettingsContext.Provider
      value={{
        appearance,
        setAppearance: (value) => update({ appearance: value }),
        reflectionStartHour,
        setReflectionStartHour: (hour) => update({ reflectionStartHour: hour }),
        reflectionEndHour,
        setReflectionEndHour: (hour) => update({ reflectionEndHour: hour }),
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
