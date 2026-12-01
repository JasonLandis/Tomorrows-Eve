import { supabase } from "./supabase";

export type AppearanceSetting = "system" | "light" | "dark";

// Settings stored in the `settings` table and shared across the user's devices.
// reminderEnabled is per-device (notification permission is per-device) and isn't synced.
export type SyncedSettings = {
  appearance: AppearanceSetting;
  reflectionStartHour: number;
  reflectionEndHour: number;
};

export async function getSettings(): Promise<SyncedSettings | null> {
  const { data, error } = await supabase
    .from("settings")
    .select("appearance, reflection_start_hour, reflection_end_hour")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    appearance: data.appearance as AppearanceSetting,
    reflectionStartHour: data.reflection_start_hour,
    reflectionEndHour: data.reflection_end_hour,
  };
}

export async function saveSettings(userId: string, settings: SyncedSettings): Promise<void> {
  const { error } = await supabase.from("settings").upsert(
    {
      user_id: userId,
      appearance: settings.appearance,
      reflection_start_hour: settings.reflectionStartHour,
      reflection_end_hour: settings.reflectionEndHour,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) throw error;
}
