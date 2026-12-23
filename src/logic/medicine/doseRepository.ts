import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { cancelOwnerReminders, reconcileOwnerReminder } from '../notifications/reminderJobs';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { type DoseOccurrenceStatus } from './medicineRules';

export { syncUpcomingDoseOccurrences, reconcileMissedDoses } from './doseScheduling';
export {
  type DoseHistoryFilter,
  type DoseHistoryEntry,
  listDoseHistory,
  correctMissedDoseToTaken,
} from './doseHistory';

export type DoseOccurrenceView = {
  id: string;
  scheduleId: string;
  medicationId: string;
  medicationName: string;
  doseLabel: string;
  doseUnits: number;
  scheduledAt: number;
  status: DoseOccurrenceStatus;
  resolvedAt: number | null;
  snoozeUntil: number | null;
};

export function formatClockTime(timestampMs: number): string {
  const date = new Date(timestampMs);
  return `${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
}

export async function listTodayDoseOccurrences(
  nowMs = Date.now()
): Promise<ActionResult<DoseOccurrenceView[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const startMs = startOfToday.getTime();
  const endMs = startMs + 24 * 60 * 60 * 1000 - 1;

  try {
    const rows = await db.getAllAsync<DoseOccurrenceView>(
      `SELECT o.id, o.schedule_id AS scheduleId,
              m.id AS medicationId, m.display_name AS medicationName,
              s.dose_label AS doseLabel, s.dose_units AS doseUnits,
              o.scheduled_at AS scheduledAt, o.status, o.resolved_at AS resolvedAt,
              (SELECT e.snooze_until FROM dose_events e
               WHERE e.occurrence_id = o.id AND e.action = 'snoozed'
               ORDER BY e.acted_at DESC LIMIT 1) AS snoozeUntil
       FROM dose_occurrences o
       JOIN medication_schedules s ON s.id = o.schedule_id
       JOIN medications m ON m.id = s.medication_id
       WHERE o.deleted_at IS NULL
         AND o.scheduled_at >= ?
         AND o.scheduled_at <= ?
       ORDER BY o.scheduled_at ASC, m.display_name COLLATE NOCASE;`,
      startMs,
      endMs
    );
    return ok(rows);
  } catch {
    return fail('Could not load today’s doses.');
  }
}

export async function recordDoseAction(input: {
  occurrenceId: string;
  action: 'taken' | 'skipped' | 'snoozed';
  snoozeMinutes?: number;
  notes?: string;
}): Promise<ActionResult<{ occurrenceId: string; warning?: string }>> {
  const now = Date.now();
  const snoozeMinutes = input.snoozeMinutes ?? 15;
  const notes = input.notes?.trim() || null;

  if (
    input.action === 'snoozed' &&
    (!Number.isSafeInteger(snoozeMinutes) || snoozeMinutes < 1 || snoozeMinutes > 240)
  ) {
    return fail('Snooze duration must be between 1 and 240 minutes.');
  }

  const writeResult = await runSessionWrite<{
    occurrenceId: string;
    timezone: string;
    snoozeUntil: number | null;
  }>(async (db) => {
    const occ = await db.getFirstAsync<{
      id: string;
      status: DoseOccurrenceStatus;
      timezone: string;
      medicationId: string;
      doseUnits: number;
    }>(
      `SELECT o.id, o.status, s.timezone,
              s.medication_id AS medicationId, s.dose_units AS doseUnits
       FROM dose_occurrences o
       JOIN medication_schedules s ON s.id = o.schedule_id
       WHERE o.id = ? AND o.deleted_at IS NULL;`,
      input.occurrenceId
    );

    if (!occ) return fail('Dose occurrence not found.');

    if (input.action === 'taken' || input.action === 'skipped') {
      if (occ.status === input.action) {
        return ok({
          occurrenceId: occ.id,
          timezone: occ.timezone,
          snoozeUntil: null,
        });
      }
      if (occ.status !== 'scheduled') {
        return fail(`This dose is already marked ${occ.status}.`);
      }

      const eventId = createRecordId();
      const idempotencyKey = `dose:${occ.id}:${input.action}`;
      const insertedEvent = await db.runAsync(
        `INSERT OR IGNORE INTO dose_events (
           id, occurrence_id, action, acted_at, snooze_until, notes, idempotency_key
         ) VALUES (?, ?, ?, ?, NULL, ?, ?);`,
        eventId,
        occ.id,
        input.action,
        now,
        notes,
        idempotencyKey
      );

      await db.runAsync(
        `UPDATE dose_occurrences
         SET status = ?, resolved_at = ?, updated_at = ?
         WHERE id = ? AND status = 'scheduled';`,
        input.action,
        now,
        now,
        occ.id
      );

      // Atomic stock decrement ONLY on newly confirmed Taken event (never on Skipped/Snoozed).
      if (input.action === 'taken' && insertedEvent.changes === 1) {
        await db.runAsync(
          `INSERT OR IGNORE INTO medication_stock_movements (
             id, medication_id, change_units, movement_type,
             dose_event_id, occurred_at, note
           ) VALUES (?, ?, ?, 'consumed', ?, ?, 'Taken dose');`,
          createRecordId(),
          occ.medicationId,
          -occ.doseUnits,
          eventId,
          now
        );
      }

      return ok({
        occurrenceId: occ.id,
        timezone: occ.timezone,
        snoozeUntil: null,
      });
    }

    if (occ.status !== 'scheduled') {
      return fail('Only scheduled doses can be snoozed.');
    }

    const snoozeUntil = now + snoozeMinutes * 60_000;
    await db.runAsync(
      `INSERT INTO dose_events (
         id, occurrence_id, action, acted_at, snooze_until, notes, idempotency_key
       ) VALUES (?, ?, 'snoozed', ?, ?, ?, ?);`,
      createRecordId(),
      occ.id,
      now,
      snoozeUntil,
      notes,
      `dose:${occ.id}:snooze:${snoozeUntil}`
    );

    return ok({
      occurrenceId: occ.id,
      timezone: occ.timezone,
      snoozeUntil,
    });
  });

  if (!writeResult.ok) return writeResult;

  if (input.action === 'taken' || input.action === 'skipped') {
    await cancelOwnerReminders('dose_occurrence', input.occurrenceId);
    return ok({ occurrenceId: input.occurrenceId });
  }

  const reminder = await reconcileOwnerReminder({
    ownerType: 'dose_occurrence',
    ownerId: input.occurrenceId,
    kind: 'dose_snooze',
    fireAtMs: writeResult.data.snoozeUntil,
    timezone: writeResult.data.timezone,
    enabled: true,
    channel: 'medication',
  });

  return ok({
    occurrenceId: input.occurrenceId,
    warning: reminder.ok ? reminder.data.warning : reminder.error,
  });
}
