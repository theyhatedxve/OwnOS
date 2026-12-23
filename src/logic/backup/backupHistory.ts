import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { BACKUP_FORMAT_VERSION } from './backupFormat';
import { type BackupHistoryEntry, type RestoreHistoryEntry } from './backupRepository';

type BackupHistoryRow = {
  id: string;
  display_name: string;
  result: 'started' | 'succeeded' | 'failed';
  file_size_bytes: number | null;
  created_at: number;
};

type RestoreHistoryRow = {
  id: string;
  backup_hash: string;
  result: 'previewed' | 'succeeded' | 'failed' | 'cancelled';
  created_at: number;
};

export async function recordRestoreHistoryEvent(
  backupHash: string,
  result: 'previewed' | 'succeeded' | 'failed' | 'cancelled',
  failureCode: string | null = null
): Promise<void> {
  const db = getActiveDatabase();
  if (!db) return;

  const now = Date.now();
  await db
    .runAsync(
      `INSERT INTO restore_history (
         id, created_at, updated_at, deleted_at,
         backup_hash, format_version, result, restored_at, failure_code
       ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?);`,
      createRecordId(),
      now,
      now,
      backupHash,
      BACKUP_FORMAT_VERSION,
      result,
      result === 'succeeded' ? now : null,
      failureCode
    )
    .catch(() => {});
}

export async function listBackupAndRestoreHistory(): Promise<
  ActionResult<{
    backups: BackupHistoryEntry[];
    restores: RestoreHistoryEntry[];
  }>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const [backupRows, restoreRows] = await Promise.all([
      db.getAllAsync<BackupHistoryRow>(
        `SELECT id, display_name, result, file_size_bytes, created_at
         FROM backup_history
         WHERE deleted_at IS NULL
         ORDER BY created_at DESC LIMIT 8;`
      ),
      db.getAllAsync<RestoreHistoryRow>(
        `SELECT id, backup_hash, result, created_at
         FROM restore_history
         WHERE deleted_at IS NULL
         ORDER BY created_at DESC LIMIT 8;`
      ),
    ]);

    return ok({
      backups: backupRows.map((row) => ({
        id: row.id,
        displayName: row.display_name,
        result: row.result,
        fileSizeBytes: row.file_size_bytes,
        createdAt: row.created_at,
      })),
      restores: restoreRows.map((row) => ({
        id: row.id,
        backupHash: row.backup_hash,
        result: row.result,
        createdAt: row.created_at,
      })),
    });
  } catch {
    return fail('Could not load backup history.');
  }
}
