import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { createEncryptedBackup, decryptAndValidateBackup } from './backupCrypto';
import {
  BACKUP_FORMAT_VERSION,
  CORE_EXPORT_TABLES,
  MAX_BACKUP_ARCHIVE_BYTES,
  MIN_BACKUP_PASSPHRASE_LENGTH,
  validateBackupPayloadStructure,
  type BackupPayload,
  type BackupPreview,
} from './backupFormat';
import { FINANCE_EXPORT_TABLES } from './financeBackupRestore';
import { MEDICINE_EXPORT_TABLES } from './medicineBackupRestore';
import { exportVaultAndFavoritesForBackup } from './vaultBackupRestore';
import { recordRestoreHistoryEvent } from './backupHistory';

export { recordRestoreHistoryEvent, listBackupAndRestoreHistory } from './backupHistory';
export { applyVerifiedRestore } from './backupRestore';

export const CURRENT_BACKUP_SCHEMA_VERSION = 4;

const ALL_EXPORT_TABLES = [
  ...CORE_EXPORT_TABLES,
  ...FINANCE_EXPORT_TABLES,
  ...MEDICINE_EXPORT_TABLES,
] as const;

export type BackupHistoryEntry = {
  id: string;
  displayName: string;
  result: 'started' | 'succeeded' | 'failed';
  fileSizeBytes: number | null;
  createdAt: number;
};

export type RestoreHistoryEntry = {
  id: string;
  backupHash: string;
  result: 'previewed' | 'succeeded' | 'failed' | 'cancelled';
  createdAt: number;
};

export type ExportBackupOutput = {
  archiveJson: string;
  displayName: string;
  payloadSha256: string;
};

export type ValidatedRestoreSession = {
  preview: BackupPreview;
  payload: BackupPayload;
  archiveHash: string;
};

export async function exportEncryptedBackupArchive(
  passphrase: string
): Promise<ActionResult<ExportBackupOutput>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  if (passphrase.length < MIN_BACKUP_PASSPHRASE_LENGTH) {
    return fail(
      `Passphrase must be at least ${MIN_BACKUP_PASSPHRASE_LENGTH} characters.`
    );
  }

  const historyId = createRecordId();
  const startedAt = Date.now();
  const dateTag = new Date(startedAt).toISOString().slice(0, 10);
  const displayName = `ownos-backup-${dateTag}.json`;

  try {
    await db.runAsync(
      `INSERT INTO backup_history (
         id, created_at, updated_at, deleted_at,
         format_version, created_for_schema, display_name,
         destination_label, result, file_size_bytes, file_sha256, completed_at
       ) VALUES (?, ?, ?, NULL, ?, ?, ?, 'manual_share', 'started', NULL, NULL, NULL);`,
      historyId,
      startedAt,
      startedAt,
      BACKUP_FORMAT_VERSION,
      CURRENT_BACKUP_SCHEMA_VERSION,
      displayName
    );

    const snapshot = await runSessionWrite<Record<string, unknown[]>>(async (txn) => {
      const tables: Record<string, unknown[]> = {};
      for (const name of ALL_EXPORT_TABLES) {
        // Task reminder opt-in lives in notification_jobs, not in tasks.
        const sql = name === 'tasks'
          ? `SELECT tasks.*, EXISTS (
               SELECT 1 FROM notification_jobs j WHERE j.owner_type = 'task'
                 AND j.owner_id = tasks.id AND j.deleted_at IS NULL
                 AND j.state IN ('pending', 'scheduled')
             ) AS reminder_enabled FROM tasks`
          : `SELECT * FROM ${name}`;
        tables[name] = await txn.getAllAsync(sql);
      }
      const vault = await exportVaultAndFavoritesForBackup(txn);
      if (!vault.ok) return vault;
      return ok({ ...tables, ...vault.data });
    });
    if (!snapshot.ok) {
      await db.runAsync('UPDATE backup_history SET result = ?, updated_at = ? WHERE id = ?',
        'failed', Date.now(), historyId);
      return snapshot;
    }
    const payload: BackupPayload = {
      schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
      exportedAt: startedAt,
      tables: snapshot.data,
    };

    const encrypted = await createEncryptedBackup(payload, passphrase);
    if (!encrypted.ok) {
      await db.runAsync(
        'UPDATE backup_history SET result = ?, updated_at = ? WHERE id = ?;',
        'failed',
        Date.now(),
        historyId
      );
      return encrypted;
    }

    const archiveJson = JSON.stringify(encrypted.data, null, 2);
    const archiveBytes = utf8ToBytes(archiveJson);
    const archiveSha256 = bytesToHex(sha256(archiveBytes));
    const completedAt = Date.now();

    await db.runAsync(
      `UPDATE backup_history
       SET result = 'succeeded',
           file_size_bytes = ?,
           file_sha256 = ?,
           completed_at = ?,
           updated_at = ?
       WHERE id = ?;`,
      archiveBytes.byteLength,
      archiveSha256,
      completedAt,
      completedAt,
      historyId
    );

    return ok({
      archiveJson,
      displayName,
      payloadSha256: encrypted.data.payloadSha256,
    });
  } catch {
    await db
      .runAsync(
        'UPDATE backup_history SET result = ?, updated_at = ? WHERE id = ?;',
        'failed',
        Date.now(),
        historyId
      )
      .catch(() => {});
    return fail('Could not create encrypted backup.');
  }
}

export async function validateAndPreviewArchiveJson(
  archiveJsonText: string,
  passphrase: string
): Promise<ActionResult<ValidatedRestoreSession>> {
  const cleanJson = archiveJsonText.trim();
  if (!cleanJson) {
    return fail('Paste an encrypted backup JSON archive first.');
  }

  if (cleanJson.length > MAX_BACKUP_ARCHIVE_BYTES) {
    return fail('Backup archive exceeds the maximum supported size.');
  }

  if (!passphrase) {
    return fail('Enter the backup passphrase.');
  }

  const archiveHash = bytesToHex(sha256(utf8ToBytes(cleanJson))).slice(0, 16);

  let rawArchive: unknown;
  try {
    rawArchive = JSON.parse(cleanJson);
  } catch {
    await recordRestoreHistoryEvent(archiveHash, 'failed', 'INVALID_JSON');
    return fail('Backup text is not valid JSON.');
  }

  const decrypted = await decryptAndValidateBackup(
    rawArchive,
    passphrase,
    CURRENT_BACKUP_SCHEMA_VERSION
  );

  if (!decrypted.ok) {
    await recordRestoreHistoryEvent(archiveHash, 'failed', 'DECRYPT_FAILED');
    return decrypted;
  }

  const structureCheck = validateBackupPayloadStructure(decrypted.data);
  if (!structureCheck.ok) {
    await recordRestoreHistoryEvent(archiveHash, 'failed', 'INVALID_TABLES');
    return structureCheck;
  }

  const tableCounts: Record<string, number> = {};
  for (const [tableName, rows] of Object.entries(decrypted.data.tables)) {
    tableCounts[tableName] = Array.isArray(rows) ? rows.length : 0;
  }

  const preview: BackupPreview = {
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: decrypted.data.schemaVersion,
    exportedAt: decrypted.data.exportedAt,
    tableCounts,
  };

  await recordRestoreHistoryEvent(archiveHash, 'previewed');

  return ok({
    preview,
    payload: decrypted.data,
    archiveHash,
  });
}
