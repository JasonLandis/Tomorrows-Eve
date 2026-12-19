import { openDatabaseSync, type SQLiteDatabase } from "expo-sqlite";
import { migrate } from "./migrations";

let db: SQLiteDatabase | null = null;

// The database is a file in the app's private storage, opened on first use.
function getDb(): SQLiteDatabase {
  if (!db) {
    db = openDatabaseSync("tomorrows-eve.db");
    migrate(db);
  }
  return db;
}

export type Entry = {
  day: string;
  message: string | null;
  satisfied: number | null; // 1 or 0 or NULL
  reflection: string | null;
};

export type Reflection = {
  satisfied: number | null; // 1 or 0 or NULL
  reflectionMessage: string | null;
  messageForTomorrow: string | null;
}

// Make sure this value matches those used in the latest version in migrations.ts
export const MAX_TEXT_LENGTH = 2000;

const COLUMNS = "day, message, satisfied, reflection";

export async function getEntries(days: string[]): Promise<Entry[]> {
  if (days.length === 0) return [];
  const placeholders = days.map(() => "?").join(", ");
  const entries = await getDb().getAllAsync<Entry>(
    `SELECT ${COLUMNS} FROM entries WHERE day IN (${placeholders})`,
    days
  );
  return entries;
}

export async function getEntry(day: string): Promise<Entry | null> {
  const entry = await getDb().getFirstAsync<Entry>(
    `SELECT ${COLUMNS} FROM entries WHERE day = ?`,
    [day]
  );
  return entry;
}

type ListEntriesOptions = {
  throughDay: string;
  limit: number;
};

export async function listEntries({
  throughDay,
  limit,
}: ListEntriesOptions): Promise<Entry[]> {
  const entries = await getDb().getAllAsync<Entry>(
    `SELECT ${COLUMNS} FROM entries WHERE day <= ? ORDER BY day DESC LIMIT ?`,
    [throughDay, limit]
  );
  return entries;
}

export async function saveReflection(
  today: string,
  tomorrow: string,
  reflection: Reflection
): Promise<void> {
  const db = getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO entries (day, satisfied, reflection) VALUES (?, ?, ?)
       ON CONFLICT (day) DO UPDATE SET satisfied = excluded.satisfied, reflection = excluded.reflection`,
      [today, reflection.satisfied, reflection.reflectionMessage]
    );
    await db.runAsync(
      `INSERT INTO entries (day, message) VALUES (?, ?)
       ON CONFLICT (day) DO UPDATE SET message = excluded.message`,
      [tomorrow, reflection.messageForTomorrow]
    );
  });
}
