import { getActiveDatabase } from '../database/connection';
import { runInTransaction } from '../database/transactions';
import {
  cancelOwnerReminders,
  reconcileOwnerReminder,
} from '../notifications/reminderJobs';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import {
  computeEventReminderFireTime,
  getDeviceTimezone,
  MAX_EVENT_DESCRIPTION_LENGTH,
  MAX_EVENT_LOCATION_LENGTH,
  MAX_EVENT_TITLE_LENGTH,
  type CalendarEventDetail,
} from './calendarLogic';

type EventSummaryRow = {
  id: string;
  title: string;
  description: string | null;
  location_text: string | null;
  start_at: number;
  end_at: number;
  timezone: string;
  all_day: number;
  reminder_offset: number | null;
};

export type SaveCalendarEventInput = {
  id: string;
  title: string;
  description: string;
  locationText: string;
  startAt: number;
  endAt: number;
  allDay: boolean;
  reminderOffsetMinutes: number | null;
};

export type SaveCalendarEventOutput = {
  id: string;
  reminderWarning?: string;
};

export async function getCalendarEventDetail(
  id: string
): Promise<ActionResult<CalendarEventDetail | null>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const row = await db.getFirstAsync<EventSummaryRow>(
      `SELECT
         e.id,
         e.title,
         e.description,
         e.location_text,
         e.start_at,
         e.end_at,
         e.timezone,
         e.all_day,
         (SELECT r.offset_minutes FROM event_reminders r
          WHERE r.event_id = e.id AND r.deleted_at IS NULL AND r.enabled = 1
          ORDER BY r.offset_minutes ASC LIMIT 1) AS reminder_offset
       FROM calendar_events e
       WHERE e.id = ? AND e.deleted_at IS NULL
       LIMIT 1;`,
      id
    );

    if (!row) return ok(null);

    return ok({
      id: row.id,
      title: row.title,
      description: row.description ?? '',
      locationText: row.location_text ?? '',
      startAt: row.start_at,
      endAt: row.end_at,
      timezone: row.timezone,
      allDay: row.all_day === 1,
      reminderOffsetMinutes:
        row.reminder_offset === null ? null : Number(row.reminder_offset),
    });
  } catch {
    return fail('Could not load event details.');
  }
}

export async function saveCalendarEvent(
  input: SaveCalendarEventInput
): Promise<ActionResult<SaveCalendarEventOutput>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const cleanTitle = input.title.trim().slice(0, MAX_EVENT_TITLE_LENGTH);
  if (!cleanTitle) {
    return fail('Event title cannot be empty.');
  }

  if (input.endAt < input.startAt) {
    return fail('End time must be at or after start time.');
  }

  const cleanLocation = input.locationText
    .trim()
    .slice(0, MAX_EVENT_LOCATION_LENGTH);
  const cleanDescription = input.description
    .trim()
    .slice(0, MAX_EVENT_DESCRIPTION_LENGTH);

  const now = Date.now();
  const timezone = getDeviceTimezone();

  const txResult = await runInTransaction(db, async (txn) => {
    await txn.runAsync(
      `INSERT INTO calendar_events (
         id, created_at, updated_at, deleted_at,
         title, description, start_at, end_at,
         timezone, all_day, location_text, recurrence_rule
       ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, NULL)
       ON CONFLICT(id) DO UPDATE SET
         updated_at = excluded.updated_at,
         deleted_at = NULL,
         title = excluded.title,
         description = excluded.description,
         start_at = excluded.start_at,
         end_at = excluded.end_at,
         timezone = excluded.timezone,
         all_day = excluded.all_day,
         location_text = excluded.location_text;`,
      input.id,
      now,
      now,
      cleanTitle,
      cleanDescription || null,
      input.startAt,
      input.endAt,
      timezone,
      input.allDay ? 1 : 0,
      cleanLocation || null
    );

    await txn.runAsync(
      `UPDATE event_reminders
       SET deleted_at = ?, updated_at = ?
       WHERE event_id = ? AND deleted_at IS NULL;`,
      now,
      now,
      input.id
    );

    if (input.reminderOffsetMinutes !== null) {
      await txn.runAsync(
        `INSERT INTO event_reminders (
           id, created_at, updated_at, deleted_at,
           event_id, offset_minutes, enabled
         ) VALUES (?, ?, ?, NULL, ?, ?, 1);`,
        createRecordId(),
        now,
        now,
        input.id,
        input.reminderOffsetMinutes
      );
    }
  });

  if (!txResult.ok) return txResult;

  const fireAtMs = computeEventReminderFireTime(
    input.startAt,
    input.allDay,
    input.reminderOffsetMinutes
  );

  const reminderResult = await reconcileOwnerReminder({
    ownerType: 'calendar_event',
    ownerId: input.id,
    kind: 'event_reminder',
    fireAtMs,
    timezone,
    enabled: input.reminderOffsetMinutes !== null,
  });

  if (!reminderResult.ok) {
    return ok({ id: input.id, reminderWarning: reminderResult.error });
  }

  return ok({
    id: input.id,
    reminderWarning: reminderResult.data.warning,
  });
}

export async function softDeleteCalendarEvent(
  id: string
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const now = Date.now();
  try {
    await db.runAsync(
      'UPDATE calendar_events SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL;',
      now,
      now,
      id
    );
    await db.runAsync(
      'UPDATE event_reminders SET deleted_at = ?, updated_at = ? WHERE event_id = ? AND deleted_at IS NULL;',
      now,
      now,
      id
    );
    await cancelOwnerReminders('calendar_event', id);
    return ok();
  } catch {
    return fail('Could not delete event.');
  }
}
