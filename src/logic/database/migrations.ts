import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import type * as SQLite from 'expo-sqlite';

import { fail, ok, type ActionResult } from '../utils/result';
import { financeTablesMigration } from './financeSchema';
import { medicineTablesMigration } from './medicineSchema';
import { initialCoreTablesMigration, type Migration } from './schema';
import { runInTransaction } from './transactions';
import { vaultAndFavoritesMigration } from './vaultSchema';

const ALL_MIGRATIONS: Migration[] = [
  initialCoreTablesMigration,
  financeTablesMigration,
  medicineTablesMigration,
  vaultAndFavoritesMigration,
];

type AppliedMigrationRow = {
  version: number;
  name: string;
  checksum: string;
};

function hashSql(sql: string): string {
  return bytesToHex(sha256(utf8ToBytes(sql.trim())));
}

// Create database tables if they have not been applied yet.
export async function runMigrations(
  db: SQLite.SQLiteDatabase,
  migrations: Migration[] = ALL_MIGRATIONS
): Promise<ActionResult<number>> {
  try {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        checksum TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );
    `);

    const appliedRows = await db.getAllAsync<AppliedMigrationRow>(
      'SELECT version, name, checksum FROM schema_migrations ORDER BY version ASC;'
    );

    let appliedCount = 0;

    for (const migration of migrations) {
      const checksum = hashSql(migration.sql);
      const existing = appliedRows.find(
        (row) => row.version === migration.version
      );

      if (existing) {
        if (existing.checksum !== checksum) {
          return fail(
            `Migration checksum mismatch for version ${migration.version} (${migration.name}).`
          );
        }
        continue;
      }

      const txResult = await runInTransaction(db, async (txn) => {
        await txn.execAsync(migration.sql);
        await txn.runAsync(
          'INSERT INTO schema_migrations (version, name, checksum, applied_at) VALUES (?, ?, ?, ?);',
          migration.version,
          migration.name,
          checksum,
          Date.now()
        );
      });

      if (!txResult.ok) return txResult;
      appliedCount += 1;
    }

    return ok(appliedCount);
  } catch {
    return fail('Failed to apply database migrations.');
  }
}
