import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { type DoseOccurrenceStatus } from './medicineRules';

export type DoseHistoryFilter = 'all' | DoseOccurrenceStatus;

export type DoseHistoryEntry = {
  id: string;
  medicationName: string;
  doseLabel: string;
  scheduledAt: number;
  status: DoseOccurrenceStatus;
  resolvedAt: number | null;
};

export async function listDoseHistory(
  statusFilter: DoseHistoryFilter = 'all',
  limit = 80
): Promise<ActionResult<DoseHistoryEntry[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  const statusParam = statusFilter === 'all' ? null : statusFilter;

  try {
    const rows = await db.getAllAsync<DoseHistoryEntry>(
      `SELECT o.id, m.display_name AS medicationName,
              s.dose_label AS doseLabel, o.scheduled_at AS scheduledAt,
              o.status, o.resolved_at AS resolvedAt
       FROM dose_occurrences o
       JOIN medication_schedules s ON s.id = o.schedule_id
       JOIN medications m ON m.id = s.medication_id
       WHERE o.deleted_at IS NULL
         AND (? IS NULL OR o.status = ?)
       ORDER BY o.scheduled_at DESC, o.id DESC
       LIMIT ?;`,
      statusParam,
      statusParam,
      limit
    );
    return ok(rows);
  } catch {
    return fail('Could not load dose history.');
  }
}

export async function correctMissedDoseToTaken(
  occurrenceId: string
): Promise<ActionResult<string>> {
  const now = Date.now();
  return runSessionWrite(async (db) => {
    const occ = await db.getFirstAsync<{
      id: string;
      status: DoseOccurrenceStatus;
      medicationId: string;
      doseUnits: number;
    }>(
      `SELECT o.id, o.status, s.medication_id AS medicationId, s.dose_units AS doseUnits
       FROM dose_occurrences o
       JOIN medication_schedules s ON s.id = o.schedule_id
       WHERE o.id = ? AND o.deleted_at IS NULL;`,
      occurrenceId
    );
    if (!occ) return fail('Dose occurrence not found.');
    if (occ.status === 'taken') return ok(occ.id);
    if (occ.status !== 'missed') {
      return fail('Only missed doses can be corrected to taken.');
    }

    const eventId = createRecordId();
    const insertedEvent = await db.runAsync(
      `INSERT OR IGNORE INTO dose_events (
         id, occurrence_id, action, acted_at, snooze_until, notes, idempotency_key
       ) VALUES (?, ?, 'corrected', ?, NULL, 'Marked taken after missed window', ?);`,
      eventId,
      occ.id,
      now,
      `dose:${occ.id}:corrected:taken`
    );

    await db.runAsync(
      `UPDATE dose_occurrences
       SET status = 'taken', resolved_at = ?, updated_at = ?
       WHERE id = ? AND status = 'missed';`,
      now,
      now,
      occ.id
    );

    if (insertedEvent.changes === 1) {
      await db.runAsync(
        `INSERT OR IGNORE INTO medication_stock_movements (
           id, medication_id, change_units, movement_type,
           dose_event_id, occurred_at, note
         ) VALUES (?, ?, ?, 'consumed', ?, ?, 'Taken dose (late)');`,
        createRecordId(),
        occ.medicationId,
        -occ.doseUnits,
        eventId,
        now
      );
    }

    return ok(occ.id);
  });
}
