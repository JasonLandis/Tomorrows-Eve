import { supabase } from "./supabase";

export const MAX_TEXT_LENGTH = 500;

export type Entry = {
  day: string;
  message: string | null;
  satisfied: boolean | null;
  reflection: string | null;
};

const COLUMNS = "day, message, satisfied, reflection";

// RLS scopes every query below to the current user:
// reads act as if they had AND user_id = auth.uid(); writes are rejected if user_id isn't auth.uid().

// SELECT day, message, satisfied, reflection FROM entries WHERE day IN (@days)
export async function getEntries(days: string[]): Promise<Entry[]> {
  const { data, error } = await supabase.from("entries").select(COLUMNS).in("day", days);
  if (error) throw error;
  return data as Entry[];
}

// SELECT day, message, satisfied, reflection FROM entries WHERE day = @day
export async function getEntry(day: string): Promise<Entry | null> {
  const { data, error } = await supabase
    .from("entries")
    .select(COLUMNS)
    .eq("day", day)
    .maybeSingle(); // Only accepts one or none
  if (error) throw error;
  return data as Entry | null;
}

type ListEntriesOptions = {
  toDay: string;
  inclusive: boolean;
  limit: number;
};

// SELECT day, message, satisfied, reflection FROM entries WHERE day <= @day ORDER BY day DESC LIMIT @limit

// SELECT day, message, satisfied, reflection FROM entries WHERE day < @day ORDER BY day DESC LIMIT @limit
export async function listEntries({
  toDay,
  inclusive,
  limit,
}: ListEntriesOptions): Promise<Entry[]> {
  const query = supabase.from("entries").select(COLUMNS);
  const { data, error } = await (
    inclusive ? query.lte("day", toDay) : query.lt("day", toDay)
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

// INSERT INTO entries (user_id, day, satisfied, reflection, updated_at)
// VALUES (@userId, @day, @satisfied, @reflection, @updated_at)
// UPDATE entries SET satisfied = @satisfied, reflection = @reflection, updated_at = @updated_at WHERE user_id = @userId AND day = @day

// INSERT INTO entries (user_id, day, message, updated_at)
// VALUES (@userId, @tomorrow, @messageForTomorrow, @updated_at)
// UPDATE entries SET message = @messageForTomorrow, updated_at = @updated_at WHERE user_id = @userId AND day = @day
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
