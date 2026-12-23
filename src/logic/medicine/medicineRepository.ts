import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { buildScheduleRule, isValidIsoDate, type ScheduleFrequency } from './medicineRules';
import { cleanOptional } from './medicationEditor';

export {
  type SaveFullMedicationInput,
  saveFullMedication,
  restockMedication,
  deleteMedication,
} from './medicationEditor';

export type MedicationScheduleView = {
  id: string;
  medicationId: string;
  doseLabel: string;
  doseUnits: number;
  scheduleRule: string;
  timezone: string;
  startDate: string;
  endDate: string | null;
  isActive: 0 | 1;
  reminderLeadMinutes: number;
};

export type MedicationView = {
  id: string;
  displayName: string;
  form: string | null;
  strengthLabel: string | null;
  instructions: string | null;
  notes: string | null;
  isActive: 0 | 1;
  stockUnits: number;
  refillThreshold: number | null;
  schedules: MedicationScheduleView[];
};

type MedicationRow = Omit<MedicationView, 'schedules'>;

export async function listMedicationsWithSchedules(): Promise<
  ActionResult<MedicationView[]>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const [meds, schedules] = await Promise.all([
      db.getAllAsync<MedicationRow>(`
        SELECT m.id, m.display_name AS displayName, m.form,
               m.strength_label AS strengthLabel, m.instructions,
               m.notes, m.is_active AS isActive,
               COALESCE((
                 SELECT SUM(s.change_units)
                 FROM medication_stock_movements s
                 WHERE s.medication_id = m.id
               ), 0) AS stockUnits,
               r.threshold_units AS refillThreshold
        FROM medications m
        LEFT JOIN refill_rules r
          ON r.medication_id = m.id AND r.deleted_at IS NULL
        WHERE m.deleted_at IS NULL
        ORDER BY m.is_active DESC, m.display_name COLLATE NOCASE, m.id;
      `),
      db.getAllAsync<MedicationScheduleView>(`
        SELECT id, medication_id AS medicationId, dose_label AS doseLabel,
               dose_units AS doseUnits, schedule_rule AS scheduleRule,
               timezone, start_date AS startDate, end_date AS endDate,
               is_active AS isActive, reminder_lead_minutes AS reminderLeadMinutes
        FROM medication_schedules
        WHERE deleted_at IS NULL
        ORDER BY is_active DESC, start_date ASC, id ASC;
      `),
    ]);

    return ok(
      meds.map((med) => ({
        ...med,
        schedules: schedules.filter((item) => item.medicationId === med.id),
      }))
    );
  } catch {
    return fail('Could not load medications.');
  }
}

export async function createMedication(input: {
  displayName: string;
  form?: string;
  strengthLabel?: string;
  instructions?: string;
  notes?: string;
}): Promise<ActionResult<string>> {
  const displayName = input.displayName.trim();
  if (!displayName || displayName.length > 120) {
    return fail('Enter a medication name of 1 to 120 characters.');
  }

  return runSessionWrite(async (db) => {
    const id = createRecordId();
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO medications (
         id, created_at, updated_at, display_name, form,
         strength_label, instructions, is_active, notes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?);`,
      id,
      now,
      now,
      displayName,
      cleanOptional(input.form),
      cleanOptional(input.strengthLabel),
      cleanOptional(input.instructions),
      cleanOptional(input.notes)
    );
    return ok(id);
  });
}

export async function toggleMedicationActive(
  medicationId: string,
  isActive: boolean
): Promise<ActionResult<string>> {
  return runSessionWrite(async (db) => {
    const result = await db.runAsync(
      `UPDATE medications
       SET is_active = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL;`,
      isActive ? 1 : 0,
      Date.now(),
      medicationId
    );
    return result.changes === 1
      ? ok(medicationId)
      : fail('Medication not found.');
  });
}

export async function createMedicationSchedule(input: {
  medicationId: string;
  doseLabel: string;
  doseUnits: number;
  frequency: ScheduleFrequency;
  timeHHMM: string;
  startDate: string;
  endDate?: string;
  reminderLeadMinutes?: number;
}): Promise<ActionResult<string>> {
  const doseLabel = input.doseLabel.trim();
  if (!doseLabel || doseLabel.length > 120) {
    return fail('Enter a dose label (e.g., "1 tablet").');
  }

  if (!Number.isSafeInteger(input.doseUnits) || input.doseUnits <= 0) {
    return fail('Dose units must be a whole number of 1 or more.');
  }

  const rule = buildScheduleRule(input.frequency, input.timeHHMM);
  if (!rule.ok) return rule;

  const startDate = input.startDate.trim();
  if (!isValidIsoDate(startDate)) {
    return fail('Enter a valid start date in YYYY-MM-DD format.');
  }

  const endDate = cleanOptional(input.endDate);
  if (endDate) {
    if (!isValidIsoDate(endDate)) {
      return fail('Enter a valid end date in YYYY-MM-DD format or leave blank.');
    }
    if (endDate < startDate) {
      return fail('End date cannot be earlier than start date.');
    }
  }

  const leadMinutes = input.reminderLeadMinutes ?? 0;
  if (!Number.isSafeInteger(leadMinutes) || leadMinutes < 0) {
    return fail('Reminder lead minutes cannot be negative.');
  }

  return runSessionWrite(async (db) => {
    const med = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM medications WHERE id = ? AND deleted_at IS NULL;',
      input.medicationId
    );
    if (!med) return fail('Choose an existing medication.');

    const id = createRecordId();
    const now = Date.now();
    const timezone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

    await db.runAsync(
      `INSERT INTO medication_schedules (
         id, created_at, updated_at, medication_id, dose_label,
         dose_units, schedule_rule, timezone, start_date, end_date,
         is_active, reminder_lead_minutes
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?);`,
      id,
      now,
      now,
      input.medicationId,
      doseLabel,
      input.doseUnits,
      rule.data,
      timezone,
      startDate,
      endDate,
      leadMinutes
    );
    return ok(id);
  });
}

export async function toggleScheduleActive(
  scheduleId: string,
  isActive: boolean
): Promise<ActionResult<string>> {
  return runSessionWrite(async (db) => {
    const result = await db.runAsync(
      `UPDATE medication_schedules
       SET is_active = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL;`,
      isActive ? 1 : 0,
      Date.now(),
      scheduleId
    );
    return result.changes === 1
      ? ok(scheduleId)
      : fail('Medication schedule not found.');
  });
}
