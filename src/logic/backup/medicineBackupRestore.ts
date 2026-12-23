import type { SQLiteDatabase } from 'expo-sqlite';

export const MEDICINE_EXPORT_TABLES = [
  'medications',
  'medication_schedules',
  'dose_occurrences',
  'dose_events',
  'medication_stock_movements',
  'refill_rules',
] as const;

function asRowArray(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null
  );
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function numOrDefault(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

// Deletes all Phase 3 medication tables in strict reverse-FK order (respecting ON DELETE RESTRICT).
export async function clearMedicineTablesInTxn(txn: SQLiteDatabase): Promise<void> {
  await txn.execAsync(`
    DELETE FROM refill_rules;
    DELETE FROM medication_stock_movements;
    DELETE FROM dose_events;
    DELETE FROM dose_occurrences;
    DELETE FROM medication_schedules;
    DELETE FROM medications;
  `);
}

// Restores all Phase 3 medication tables in strict parent-first FK order.
export async function restoreMedicineTablesInTxn(
  txn: SQLiteDatabase,
  tables: Record<string, unknown[]>,
  now: number
): Promise<void> {
  for (const row of asRowArray(tables.medications)) {
    if (typeof row.id !== 'string' || typeof row.display_name !== 'string') {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO medications (
         id, created_at, updated_at, deleted_at, display_name,
         form, strength_label, instructions, is_active, notes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.display_name,
      strOrNull(row.form),
      strOrNull(row.strength_label),
      strOrNull(row.instructions),
      numOrDefault(row.is_active, 1) === 1 ? 1 : 0,
      strOrNull(row.notes)
    );
  }

  for (const row of asRowArray(tables.medication_schedules)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.medication_id !== 'string' ||
      typeof row.dose_label !== 'string' ||
      typeof row.schedule_rule !== 'string' ||
      typeof row.start_date !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO medication_schedules (
         id, created_at, updated_at, deleted_at, medication_id,
         dose_label, dose_units, schedule_rule, timezone,
         start_date, end_date, is_active, reminder_lead_minutes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.medication_id,
      row.dose_label,
      Math.max(1, numOrDefault(row.dose_units, 1)),
      row.schedule_rule,
      typeof row.timezone === 'string' ? row.timezone : 'UTC',
      row.start_date,
      strOrNull(row.end_date),
      numOrDefault(row.is_active, 1) === 1 ? 1 : 0,
      Math.max(0, numOrDefault(row.reminder_lead_minutes, 0))
    );
  }

  for (const row of asRowArray(tables.dose_occurrences)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.schedule_id !== 'string' ||
      typeof row.status !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    const isResolved = row.status !== 'scheduled';
    const resolvedAt = isResolved ? numOrDefault(row.resolved_at, now) : null;

    await txn.runAsync(
      `INSERT INTO dose_occurrences (
         id, created_at, updated_at, deleted_at, schedule_id,
         scheduled_at, status, resolved_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.schedule_id,
      numOrDefault(row.scheduled_at, now),
      row.status,
      resolvedAt
    );
  }

  for (const row of asRowArray(tables.dose_events)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.occurrence_id !== 'string' ||
      typeof row.action !== 'string' ||
      typeof row.idempotency_key !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO dose_events (
         id, occurrence_id, action, acted_at, snooze_until, notes, idempotency_key
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      row.occurrence_id,
      row.action,
      numOrDefault(row.acted_at, now),
      numOrNull(row.snooze_until),
      strOrNull(row.notes),
      row.idempotency_key
    );
  }

  for (const row of asRowArray(tables.medication_stock_movements)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.medication_id !== 'string' ||
      typeof row.movement_type !== 'string' ||
      typeof row.change_units !== 'number' ||
      row.change_units === 0
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO medication_stock_movements (
         id, medication_id, change_units, movement_type,
         dose_event_id, occurred_at, note
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      row.medication_id,
      row.change_units,
      row.movement_type,
      strOrNull(row.dose_event_id),
      numOrDefault(row.occurred_at, now),
      strOrNull(row.note)
    );
  }

  for (const row of asRowArray(tables.refill_rules)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.medication_id !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO refill_rules (
         id, created_at, updated_at, deleted_at, medication_id,
         threshold_units, lead_days, enabled, preferred_reminder_time
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.medication_id,
      Math.max(0, numOrDefault(row.threshold_units, 0)),
      numOrNull(row.lead_days),
      numOrDefault(row.enabled, 1) === 1 ? 1 : 0,
      strOrNull(row.preferred_reminder_time)
    );
  }
}
