import { supabase } from "./supabase";

export const MAX_TEXT_LENGTH = 500;

export type Entry = {
  day: string;
  message: string | null;
  satisfied: boolean | null;
  reflection: string | null;
};

const COLUMNS = "day, message, satisfied, reflection";

export async function getEntries(days: string[]): Promise<Entry[]> {
  const { data, error } = await supabase.from("entries").select(COLUMNS).in("day", days);
  if (error) throw error;
  return data as Entry[];
}

export async function getEntry(day: string): Promise<Entry | null> {
  const { data, error } = await supabase
    .from("entries")
    .select(COLUMNS)
    .eq("day", day)
    .maybeSingle();
  if (error) throw error;
  return data as Entry | null;
}

type ListEntriesOptions = {
  throughDay: string;
  beforeDay?: string;
  limit: number;
};

export async function listEntries({
  throughDay,
  beforeDay,
  limit,
}: ListEntriesOptions): Promise<Entry[]> {
  const query = supabase.from("entries").select(COLUMNS);
  const { data, error } = await (
    beforeDay ? query.lt("day", beforeDay) : query.lte("day", throughDay)
  )
    .order("day", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as Entry[];
}

type ReflectionInput = {
  satisfied: boolean;
  reflectionMessage: string;
  messageForTomorrow: string;
};

export async function saveReflection(
  userId: string,
  day: string,
  tomorrow: string,
  r: ReflectionInput
): Promise<void> {
  const updated_at = new Date().toISOString();
  const [today, next] = await Promise.all([
    supabase.from("entries").upsert(
      {
        user_id: userId,
        day,
        satisfied: r.satisfied,
        reflection: r.reflectionMessage || null,
        updated_at,
      },
      { onConflict: "user_id,day" }
    ),
    supabase
      .from("entries")
      .upsert(
        { user_id: userId, day: tomorrow, message: r.messageForTomorrow, updated_at },
        { onConflict: "user_id,day" }
      ),
  ]);
  if (today.error) throw today.error;
  if (next.error) throw next.error;
}
