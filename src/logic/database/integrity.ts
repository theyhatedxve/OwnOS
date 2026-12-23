import type * as SQLite from 'expo-sqlite';
import { fail, ok, type ActionResult } from '../utils/result';

export async function verifyDatabaseIntegrity(
  db: SQLite.SQLiteDatabase
): Promise<ActionResult<void>> {
  try {
    const integrity = await db.getFirstAsync<{ integrity_check: string }>(
      'PRAGMA integrity_check;'
    );
    if (!integrity || integrity.integrity_check !== 'ok') {
      return fail('Database integrity check failed.');
    }

    const fkViolations = await db.getAllAsync<Record<string, unknown>>(
      'PRAGMA foreign_key_check;'
    );
    if (fkViolations.length > 0) {
      return fail(`Found ${fkViolations.length} foreign key violation(s).`);
    }

    return ok();
  } catch {
    return fail('Failed to run database integrity checks.');
  }
}
