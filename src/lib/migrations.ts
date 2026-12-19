import type { SQLiteDatabase } from "expo-sqlite";

// Bump when the schema changes, and add a step to migrate() that upgrades from the previous version.
const DATABASE_VERSION = 1;

// PRAGMA user_version is an integer SQLite stores in the file, starting at 0.
// It records which schema version the file has, so each step runs once.
export function migrate(db: SQLiteDatabase) {
  const row = db.getFirstSync<{ user_version: number }>("PRAGMA user_version");
  const version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  db.withTransactionSync(() => {
    if (version < 1) {
      db.execSync(`
        CREATE TABLE entries (
          day TEXT PRIMARY KEY NOT NULL,
          message TEXT CHECK (length(message) <= 2000),
          satisfied INTEGER CHECK (satisfied IN (0, 1)),
          reflection TEXT CHECK (length(reflection) <= 2000)
        );
      `);
    }
    db.execSync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}
