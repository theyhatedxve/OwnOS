import * as Notifications from 'expo-notifications';

import type { SQLiteDatabase } from 'expo-sqlite';
import { computeEventReminderFireTime } from '../calendar/calendarLogic';
import { getActiveDatabase } from '../database/connection';
import { verifyDatabaseIntegrity } from '../database/integrity';
import { runInTransaction } from '../database/transactions';
import { cleanupOrphanFavorites } from '../favorites/favoritesRepository';
import { verifyFinanceIntegrity } from '../finance/financeIntegrity';
import { verifyMedicineIntegrity } from '../medicine/medicineIntegrity';
import { reconcileRemindersOnUnlock } from '../notifications/reconcileOnUnlock';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { BACKUP_FORMAT_VERSION, validateBackupPayloadStructure } from './backupFormat';
import { clearFinanceTablesInTxn, restoreFinanceTablesInTxn } from './financeBackupRestore';
import { clearMedicineTablesInTxn, restoreMedicineTablesInTxn } from './medicineBackupRestore';
import { clearVaultAndFavoritesInTxn, restoreVaultAndFavoritesInTxn } from './vaultBackupRestore';
import { type ValidatedRestoreSession } from './backupRepository';
import { recordRestoreHistoryEvent } from './backupHistory';
import { strOrNull, restoreCoreTablesInTxn } from './coreBackupRestore';

// Only future reminders are scheduled. Older archives lack task reminder opt-in.
async function restoreReminders(db: SQLiteDatabase, tasks: Record<string, unknown>[], now: number) {
  async function add(owner: string, id: string, kind: string, fireAt: number, timezone: string) {
    if (fireAt <= now) return;
    await db.runAsync(
      `INSERT INTO notification_jobs (id, created_at, updated_at, owner_type, owner_id,
         kind, fire_at, timezone, state, generation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 1)`,
      createRecordId(), now, now, owner, id, kind, fireAt, timezone
    );
  }
  for (const task of tasks) {
    if (task.reminder_enabled === 1 && task.deleted_at == null && task.status !== 'done' &&
        typeof task.id === 'string' && typeof task.due_at === 'number') {
      await add('task', task.id, 'due_reminder', task.due_at, strOrNull(task.due_timezone) ?? 'UTC');
    }
  }
  const events = await db.getAllAsync<{
    id: string; start_at: number; all_day: number; offset_minutes: number; timezone: string;
  }>(`SELECT e.id, e.start_at, e.all_day, e.timezone, r.offset_minutes
      FROM calendar_events e JOIN event_reminders r ON r.event_id = e.id
      WHERE e.deleted_at IS NULL AND r.deleted_at IS NULL AND r.enabled = 1`);
  for (const event of events) {
    const fireAt = computeEventReminderFireTime(event.start_at, event.all_day === 1, event.offset_minutes);
    if (fireAt !== null) await add('calendar_event', event.id, 'event_reminder', fireAt, event.timezone);
  }
}

// Atomically replace Phase 1 records from a verified backup payload, then check integrity.
export async function applyVerifiedRestore(
  session: ValidatedRestoreSession
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const checked = validateBackupPayloadStructure(session.payload);
  if (!checked.ok) return checked;
  const tables = session.payload.tables;
  const now = Date.now();

  const txResult = await runInTransaction(db, async (txn) => {
    // 1. Clear Phase 4 vault/favorites, Phase 3 medicine, Phase 2 finance, then Phase 1 child tables.
    await clearVaultAndFavoritesInTxn(txn);
    await clearMedicineTablesInTxn(txn);
    await clearFinanceTablesInTxn(txn);
    await txn.execAsync(`
      DELETE FROM record_links;
      DELETE FROM folder_memberships;
      DELETE FROM event_reminders;
      DELETE FROM task_checklist_items;
      DELETE FROM note_revisions;
      DELETE FROM notification_jobs;
      DELETE FROM folders;
      DELETE FROM calendar_events;
      DELETE FROM tasks;
      DELETE FROM notes;
      DELETE FROM app_settings;
    `);

    const taskRows = await restoreCoreTablesInTxn(txn, tables, now);

    // 9. Restore Phase 2 finance, Phase 3 medicine, and Phase 4 vault/favorites in FK-safe order.
    await restoreFinanceTablesInTxn(txn, tables, now);
    await restoreMedicineTablesInTxn(txn, tables, now);
    await restoreVaultAndFavoritesInTxn(txn, tables, now);

    await restoreReminders(txn, taskRows, now);

    // 10. Validate domain invariants BEFORE commit so invalid backups roll back completely.
    const financeCheck = await verifyFinanceIntegrity(txn);
    if (!financeCheck.ok) {
      throw new Error(financeCheck.error);
    }

    const medicineCheck = await verifyMedicineIntegrity(txn);
    if (!medicineCheck.ok) {
      throw new Error(medicineCheck.error);
    }

    // 11. Record succeeded restore in restore_history.
    await txn.runAsync(
      `INSERT INTO restore_history (
         id, created_at, updated_at, deleted_at,
         backup_hash, format_version, result, restored_at, failure_code
       ) VALUES (?, ?, ?, NULL, ?, ?, 'succeeded', ?, NULL);`,
      createRecordId(),
      now,
      now,
      session.archiveHash,
      BACKUP_FORMAT_VERSION,
      now
    );
  });

  if (!txResult.ok) {
    await recordRestoreHistoryEvent(session.archiveHash, 'failed', 'TX_FAILED');
    return txResult;
  }

  const integrityResult = await verifyDatabaseIntegrity(db);
  if (!integrityResult.ok) {
    return integrityResult;
  }

  const financeIntegrity = await verifyFinanceIntegrity(db);
  if (!financeIntegrity.ok) {
    return financeIntegrity;
  }

  const medicineIntegrity = await verifyMedicineIntegrity(db);
  if (!medicineIntegrity.ok) {
    return medicineIntegrity;
  }

  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  await cleanupOrphanFavorites().catch(() => {});
  await reconcileRemindersOnUnlock().catch(() => {});
  return ok();
}
