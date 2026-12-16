import { openDatabaseSync, type SQLiteDatabase } from "expo-sqlite";

export const MAX_TEXT_LENGTH = 500;

export type Entry = {
  day: string;
  message: string | null;
  satisfied: boolean | null;
  reflection: string | null;
};

// SQLite has no boolean type: satisfied is stored as 1, 0 or NULL.
type EntryRow = Omit<Entry, "satisfied"> & { satisfied: number | null };

function toEntry(row: EntryRow): Entry {
  return { ...row, satisfied: row.satisfied === null ? null : row.satisfied === 1 };
}

const COLUMNS = "day, message, satisfied, reflection";

// Bump when the schema changes, and add a step to migrate() that upgrades from the previous version.
const DATABASE_VERSION = 1;

let db: SQLiteDatabase | null = null;

// The database is a file in the app's private storage, opened on first use.
function getDb(): SQLiteDatabase {
  if (!db) {
    db = openDatabaseSync("tomorrows-eve.db");
    migrate(db);
  }
  return db;
}

// PRAGMA user_version is an integer SQLite stores in the file, starting at 0.
// It records which schema version the file has, so each step runs once.
function migrate(db: SQLiteDatabase) {
  const row = db.getFirstSync<{ user_version: number }>("PRAGMA user_version");
  const version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  db.withTransactionSync(() => {
    if (version < 1) {
      // day is the app day, "YYYY-MM-DD". message is the note written the night before for that day;
      // satisfied and reflection are filled in that evening.
      db.execSync(`
        CREATE TABLE entries (
          day TEXT PRIMARY KEY NOT NULL,
          message TEXT CHECK (length(message) <= ${MAX_TEXT_LENGTH}),
          reflection TEXT CHECK (length(reflection) <= ${MAX_TEXT_LENGTH}),
          satisfied INTEGER CHECK (satisfied IN (0, 1))
        );
      `);
    }
    db.execSync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}

// SELECT day, message, satisfied, reflection FROM entries WHERE day IN (@days)
export async function getEntries(days: string[]): Promise<Entry[]> {
  if (days.length === 0) return [];
  const placeholders = days.map(() => "?").join(", ");
  const rows = await getDb().getAllAsync<EntryRow>(
    `SELECT ${COLUMNS} FROM entries WHERE day IN (${placeholders})`,
    days
  );
  return rows.map(toEntry);
}

// SELECT day, message, satisfied, reflection FROM entries WHERE day = @day
export async function getEntry(day: string): Promise<Entry | null> {
  const row = await getDb().getFirstAsync<EntryRow>(
    `SELECT ${COLUMNS} FROM entries WHERE day = ?`,
    [day]
  );
  return row ? toEntry(row) : null;
}

type ListEntriesOptions = {
  throughDay: string;
  limit: number;
};

// SELECT day, message, satisfied, reflection FROM entries WHERE day <= @day ORDER BY day DESC LIMIT @limit
export async function listEntries({
  throughDay,
  limit,
}: ListEntriesOptions): Promise<Entry[]> {
  const rows = await getDb().getAllAsync<EntryRow>(
    `SELECT ${COLUMNS} FROM entries WHERE day <= ? ORDER BY day DESC LIMIT ?`,
    [throughDay, limit]
  );
  return rows.map(toEntry);
}

type ReflectionInput = {
  satisfied: boolean;
  reflectionMessage: string;
  messageForTomorrow: string;
};

// Both writes are upserts: insert the day's row, or update the given columns if it already exists.
// They run in one transaction, so a failure saves neither.
export async function saveReflection(
  day: string,
  tomorrow: string,
  r: ReflectionInput
): Promise<void> {
  const db = getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO entries (day, satisfied, reflection) VALUES (?, ?, ?)
       ON CONFLICT (day) DO UPDATE SET satisfied = excluded.satisfied, reflection = excluded.reflection`,
      [day, r.satisfied ? 1 : 0, r.reflectionMessage || null]
    );
    await db.runAsync(
      `INSERT INTO entries (day, message) VALUES (?, ?)
       ON CONFLICT (day) DO UPDATE SET message = excluded.message`,
      [tomorrow, r.messageForTomorrow]
    );
  });
}
