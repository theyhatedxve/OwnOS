import { runSessionWrite } from '../auth/authService';
import {
  cancelOwnerReminders,
  hasActiveOwnerReminder,
  reconcileOwnerReminder,
} from '../notifications/reminderJobs';
import { createRecordId } from '../utils/id';
import { ok, type ActionResult } from '../utils/result';
import { expandScheduleOccurrences, isDoseOverdueMissed } from './medicineRules';

export async function syncUpcomingDoseOccurrences(
  nowMs = Date.now()
): Promise<ActionResult<{ createdCount: number; warning?: string }>> {
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const windowStartMs = startOfToday.getTime();
  const windowEndMs = windowStartMs + 2 * 24 * 60 * 60 * 1000 - 1;

  const syncResult = await runSessionWrite<{
    createdCount: number;
    upcomingToSchedule: {
      occurrenceId: string;
      fireAtMs: number;
      timezone: string;
    }[];
  }>(async (db) => {
    const schedules = await db.getAllAsync<{
      id: string;
      scheduleRule: string;
      startDate: string;
      endDate: string | null;
      timezone: string;
      reminderLeadMinutes: number;
    }>(`
      SELECT s.id, s.schedule_rule AS scheduleRule, s.start_date AS startDate,
             s.end_date AS endDate, s.timezone,
             s.reminder_lead_minutes AS reminderLeadMinutes
      FROM medication_schedules s
      JOIN medications m ON m.id = s.medication_id
      WHERE s.is_active = 1
        AND s.deleted_at IS NULL
        AND m.is_active = 1
        AND m.deleted_at IS NULL;
    `);

    let createdCount = 0;

    for (const sched of schedules) {
      const expanded = expandScheduleOccurrences({
        scheduleRule: sched.scheduleRule,
        startDate: sched.startDate,
        endDate: sched.endDate,
        windowStartMs,
        windowEndMs,
      });
      if (!expanded.ok) continue;

      for (const scheduledAt of expanded.data) {
        const now = Date.now();
        const insert = await db.runAsync(
          `INSERT OR IGNORE INTO dose_occurrences (
             id, created_at, updated_at, schedule_id, scheduled_at, status, resolved_at
           ) VALUES (?, ?, ?, ?, ?, 'scheduled', NULL);`,
          createRecordId(),
          now,
          now,
          sched.id,
          scheduledAt
        );
        if (insert.changes === 1) {
          createdCount += 1;
        }
      }
    }

    const futureScheduled = await db.getAllAsync<{
      occurrenceId: string;
      scheduledAt: number;
      timezone: string;
      reminderLeadMinutes: number;
    }>(
      `SELECT o.id AS occurrenceId, o.scheduled_at AS scheduledAt,
              s.timezone, s.reminder_lead_minutes AS reminderLeadMinutes
       FROM dose_occurrences o
       JOIN medication_schedules s ON s.id = o.schedule_id
       WHERE o.status = 'scheduled'
         AND o.deleted_at IS NULL
         AND o.scheduled_at > ?
         AND o.scheduled_at <= ?;`,
      nowMs,
      windowEndMs
    );

    const upcomingToSchedule = futureScheduled.map((row) => ({
      occurrenceId: row.occurrenceId,
      fireAtMs: row.scheduledAt - row.reminderLeadMinutes * 60_000,
      timezone: row.timezone,
    }));

    return ok({ createdCount, upcomingToSchedule });
  });

  if (!syncResult.ok) return syncResult;

  let warning: string | undefined;
  for (const item of syncResult.data.upcomingToSchedule) {
    if (item.fireAtMs <= Date.now()) continue;
    const alreadyScheduled = await hasActiveOwnerReminder(
      'dose_occurrence',
      item.occurrenceId
    );
    if (alreadyScheduled) continue;

    const scheduled = await reconcileOwnerReminder({
      ownerType: 'dose_occurrence',
      ownerId: item.occurrenceId,
      kind: 'dose_due',
      fireAtMs: item.fireAtMs,
      timezone: item.timezone,
      enabled: true,
      channel: 'medication',
    });
    if (scheduled.ok && scheduled.data.warning && !warning) {
      warning = scheduled.data.warning;
    }
  }

  return ok({ createdCount: syncResult.data.createdCount, warning });
}

// Marks unresolved doses past the grace window as 'missed' without ever auto-marking taken.
export async function reconcileMissedDoses(
  nowMs = Date.now()
): Promise<ActionResult<number>> {
  const result = await runSessionWrite<string[]>(async (db) => {
    const candidates = await db.getAllAsync<{
      id: string;
      scheduledAt: number;
      snoozeUntil: number | null;
    }>(
      `SELECT o.id, o.scheduled_at AS scheduledAt,
              (SELECT e.snooze_until FROM dose_events e
               WHERE e.occurrence_id = o.id AND e.action = 'snoozed'
               ORDER BY e.acted_at DESC LIMIT 1) AS snoozeUntil
       FROM dose_occurrences o
       WHERE o.status = 'scheduled'
         AND o.deleted_at IS NULL
         AND o.scheduled_at < ?;`,
      nowMs
    );

    const missedIds: string[] = [];
    for (const row of candidates) {
      if (!isDoseOverdueMissed(row.scheduledAt, row.snoozeUntil, nowMs)) {
        continue;
      }
      const updated = await db.runAsync(
        `UPDATE dose_occurrences
         SET status = 'missed', resolved_at = ?, updated_at = ?
         WHERE id = ? AND status = 'scheduled';`,
        nowMs,
        nowMs,
        row.id
      );
      if (updated.changes === 1) {
        missedIds.push(row.id);
      }
    }
    return ok(missedIds);
  });

  if (!result.ok) return result;

  for (const id of result.data) {
    await cancelOwnerReminders('dose_occurrence', id);
  }
  return ok(result.data.length);
}
