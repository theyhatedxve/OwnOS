import { runSessionWrite } from '../auth/authService';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { buildScheduleRule, isValidIsoDate, type ScheduleFrequency } from './medicineRules';

export function cleanOptional(value?: string): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export type SaveFullMedicationInput = {
  id?: string;
  displayName: string;
  form?: string;
  strengthLabel?: string;
  instructions?: string;
  stockUnits: number;
  refillThreshold: number;
  doseLabel: string;
  doseUnits: number;
  frequency: ScheduleFrequency;
  timeHHMM: string;
  startDate: string;
};

export async function saveFullMedication(
  input: SaveFullMedicationInput
): Promise<ActionResult<string>> {
  const displayName = input.displayName.trim();
  if (!displayName || displayName.length > 120) {
    return fail('Enter a medicine name (1–120 characters).');
  }
  const doseLabel = input.doseLabel.trim() || '1 tablet';
  if (!Number.isSafeInteger(input.doseUnits) || input.doseUnits <= 0) {
    return fail('Dose units must be at least 1.');
  }
  if (!Number.isSafeInteger(input.stockUnits) || input.stockUnits < 0) {
    return fail('Remaining stock must be 0 or more.');
  }
  if (
    !Number.isSafeInteger(input.refillThreshold) ||
    input.refillThreshold < 0
  ) {
    return fail('Buy reminder threshold must be 0 or more.');
  }

  const rule = buildScheduleRule(input.frequency, input.timeHHMM);
  if (!rule.ok) return rule;

  const startDate = input.startDate.trim();
  if (!isValidIsoDate(startDate)) {
    return fail('Invalid start date.');
  }

  return runSessionWrite(async (db) => {
    const now = Date.now();
    const timezone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const medId = input.id ?? createRecordId();

    if (input.id) {
      await db.runAsync(
        `UPDATE medications
         SET updated_at = ?, display_name = ?, form = ?, strength_label = ?, instructions = ?
         WHERE id = ? AND deleted_at IS NULL;`,
        now,
        displayName,
        cleanOptional(input.form),
        cleanOptional(input.strengthLabel),
        cleanOptional(input.instructions),
        medId
      );

      // Compute stock delta
      const curRow = await db.getFirstAsync<{ total: number }>(
        'SELECT COALESCE(SUM(change_units), 0) AS total FROM medication_stock_movements WHERE medication_id = ?;',
        medId
      );
      const currentStock = Number(curRow?.total) || 0;
      const delta = input.stockUnits - currentStock;
      if (delta !== 0) {
        await db.runAsync(
          `INSERT INTO medication_stock_movements (
             id, medication_id, change_units, movement_type, dose_event_id, occurred_at, note
           ) VALUES (?, ?, ?, 'correction', NULL, ?, 'Updated stock count');`,
          createRecordId(),
          medId,
          delta,
          now
        );
      }

      // Update primary schedule if one exists, else create one
      const existingSched = await db.getFirstAsync<{ id: string }>(
        `SELECT id FROM medication_schedules
         WHERE medication_id = ? AND deleted_at IS NULL
         ORDER BY is_active DESC, created_at ASC LIMIT 1;`,
        medId
      );
      if (existingSched) {
        await db.runAsync(
          `UPDATE medication_schedules
           SET updated_at = ?, dose_label = ?, dose_units = ?, schedule_rule = ?, timezone = ?, is_active = 1
           WHERE id = ?;`,
          now,
          doseLabel,
          input.doseUnits,
          rule.data,
          timezone,
          existingSched.id
        );
      } else {
        await db.runAsync(
          `INSERT INTO medication_schedules (
             id, created_at, updated_at, medication_id, dose_label,
             dose_units, schedule_rule, timezone, start_date, end_date,
             is_active, reminder_lead_minutes
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, 0);`,
          createRecordId(),
          now,
          now,
          medId,
          doseLabel,
          input.doseUnits,
          rule.data,
          timezone,
          startDate
        );
      }
    } else {
      await db.runAsync(
        `INSERT INTO medications (
           id, created_at, updated_at, display_name, form,
           strength_label, instructions, is_active, notes
         ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, NULL);`,
        medId,
        now,
        now,
        displayName,
        cleanOptional(input.form),
        cleanOptional(input.strengthLabel),
        cleanOptional(input.instructions)
      );

      if (input.stockUnits > 0) {
        await db.runAsync(
          `INSERT INTO medication_stock_movements (
             id, medication_id, change_units, movement_type, dose_event_id, occurred_at, note
           ) VALUES (?, ?, ?, 'restock', NULL, ?, 'Initial stock');`,
          createRecordId(),
          medId,
          input.stockUnits,
          now
        );
      }

      await db.runAsync(
        `INSERT INTO medication_schedules (
           id, created_at, updated_at, medication_id, dose_label,
           dose_units, schedule_rule, timezone, start_date, end_date,
           is_active, reminder_lead_minutes
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, 0);`,
        createRecordId(),
        now,
        now,
        medId,
        doseLabel,
        input.doseUnits,
        rule.data,
        timezone,
        startDate
      );
    }

    // Upsert refill rule ("remind to buy medicine")
    await db.runAsync(
      `INSERT INTO refill_rules (
         id, created_at, updated_at, deleted_at, medication_id,
         threshold_units, lead_days, enabled, preferred_reminder_time
       ) VALUES (?, ?, ?, NULL, ?, ?, 3, 1, ?)
       ON CONFLICT(medication_id) DO UPDATE SET
         updated_at = excluded.updated_at,
         deleted_at = NULL,
         threshold_units = excluded.threshold_units,
         enabled = 1,
         preferred_reminder_time = excluded.preferred_reminder_time;`,
      createRecordId(),
      now,
      now,
      medId,
      input.refillThreshold,
      input.timeHHMM
    );

    return ok(medId);
  });
}

export async function restockMedication(
  medicationId: string,
  addUnits: number
): Promise<ActionResult<void>> {
  if (!Number.isSafeInteger(addUnits) || addUnits <= 0) {
    return fail('Enter a positive number of units to add.');
  }
  return runSessionWrite(async (db) => {
    await db.runAsync(
      `INSERT INTO medication_stock_movements (
         id, medication_id, change_units, movement_type, dose_event_id, occurred_at, note
       ) VALUES (?, ?, ?, 'restock', NULL, ?, 'Restocked medicine');`,
      createRecordId(),
      medicationId,
      addUnits,
      Date.now()
    );
    return ok();
  });
}

export async function deleteMedication(
  medicationId: string
): Promise<ActionResult<void>> {
  return runSessionWrite(async (db) => {
    const now = Date.now();
    await db.runAsync(
      'UPDATE medications SET deleted_at = ?, is_active = 0, updated_at = ? WHERE id = ?;',
      now,
      now,
      medicationId
    );
    await db.runAsync(
      'UPDATE medication_schedules SET deleted_at = ?, is_active = 0, updated_at = ? WHERE medication_id = ?;',
      now,
      now,
      medicationId
    );
    await db.runAsync(
      'UPDATE refill_rules SET deleted_at = ?, enabled = 0, updated_at = ? WHERE medication_id = ?;',
      now,
      now,
      medicationId
    );
    return ok();
  });
}
