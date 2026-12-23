import * as SQLite from 'expo-sqlite';
import { isValidDatabaseKeyHex } from '../crypto/keyDerivation';
import { fail, ok, type ActionResult } from '../utils/result';
import { runMigrations } from './migrations';

export const DATABASE_NAME = 'ownos.db';

let activeDatabase: SQLite.SQLiteDatabase | null = null;

export function getActiveDatabase(): SQLite.SQLiteDatabase | null {
  return activeDatabase;
}

export async function openEncryptedDatabase(
  dbKeyHex: string
): Promise<ActionResult<SQLite.SQLiteDatabase>> {
  if (!isValidDatabaseKeyHex(dbKeyHex)) {
    return fail('Invalid database key.');
  }

  let db: SQLite.SQLiteDatabase | null = null;

  try {
    await closeEncryptedDatabase();
    db = await SQLite.openDatabaseAsync(DATABASE_NAME, {
      useNewConnection: true,
    });

    // PRAGMA key must run first on a SQLCipher connection.
    await db.execAsync(`PRAGMA key = "x'${dbKeyHex}'";`);
    await db.execAsync('PRAGMA foreign_keys = ON;');

    // Confirm the key can read the database before running migrations.
    await db.getFirstAsync<{ count: number }>(
      'SELECT count(*) AS count FROM sqlite_master;'
    );

    const migrationResult = await runMigrations(db);
    if (!migrationResult.ok) {
      await db.closeAsync().catch(() => {});
      activeDatabase = null;
      return migrationResult;
    }

    activeDatabase = db;
    return ok(db);
  } catch {
    if (db) {
      await db.closeAsync().catch(() => {});
    }
    activeDatabase = null;
    return fail('Could not unlock the local database.');
  }
}

export async function closeEncryptedDatabase(): Promise<void> {
  if (!activeDatabase) return;

  const db = activeDatabase;
  activeDatabase = null;
  await db.closeAsync().catch(() => {});
}

export async function resetOrphanedDatabase(): Promise<void> {
  await closeEncryptedDatabase();
  await SQLite.deleteDatabaseAsync(DATABASE_NAME).catch(() => {});
}

// Use a private keyed connection so other app queries cannot join this transaction.
export async function runEncryptedWrite<T>(
  dbKeyHex: string,
  work: (db: SQLite.SQLiteDatabase) => Promise<ActionResult<T>>
): Promise<ActionResult<T>> {
  const sessionDatabase = activeDatabase;
  if (!sessionDatabase || !isValidDatabaseKeyHex(dbKeyHex)) {
    return fail('Unlock OwnOS first.');
  }

  let db: SQLite.SQLiteDatabase | null = null;
  try {
    db = await SQLite.openDatabaseAsync(DATABASE_NAME, { useNewConnection: true });
    await db.execAsync(`PRAGMA key = "x'${dbKeyHex}'";`);
    await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 2000;');

    if (activeDatabase !== sessionDatabase) return fail('Unlock OwnOS first.');
    await db.execAsync('BEGIN IMMEDIATE;');
    try {
      const result = await work(db);
      if (!result.ok || activeDatabase !== sessionDatabase) {
        await db.execAsync('ROLLBACK;');
        return result.ok ? fail('Unlock OwnOS first.') : result;
      }
      await db.execAsync('COMMIT;');
      return result;
    } catch (cause) {
      await db.execAsync('ROLLBACK;').catch(() => {});
      throw cause;
    }
  } catch {
    return fail('Could not save the transaction. Retry with the same request ID.');
  } finally {
    await db?.closeAsync().catch(() => {});
  }
}
