import type * as SQLite from 'expo-sqlite';
import { fail, ok, type ActionResult } from '../utils/result';

// Run multiple SQL steps safely together. If anything fails, SQLite rolls everything back.
export async function runInTransaction<T>(
  db: SQLite.SQLiteDatabase,
  work: (txn: SQLite.SQLiteDatabase) => Promise<T>
): Promise<ActionResult<T>> {
  try {
    let output!: T;
    // Reuse the active connection so the SQLCipher key stays unlocked.
    await db.withTransactionAsync(async () => {
      output = await work(db);
    });
    return ok(output);
  } catch {
    return fail('Database transaction failed and was rolled back.');
  }
}
