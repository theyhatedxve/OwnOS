import type { SQLiteDatabase } from 'expo-sqlite';

import { fail, ok, type ActionResult } from '../utils/result';

// Verifies Phase 3 medication schedule, dose occurrence, and stock movement invariants.
export async function verifyMedicineIntegrity(
  db: SQLiteDatabase
): Promise<ActionResult<void>> {
  try {
    const badSchedule = await db.getFirstAsync<{ id: string }>(`
      SELECT id
      FROM medication_schedules
      WHERE end_date IS NOT NULL AND end_date < start_date
      LIMIT 1;
    `);
    if (badSchedule) {
      return fail(
        `Medication integrity check failed: invalid schedule range (${badSchedule.id}).`
      );
    }

    const badOccurrence = await db.getFirstAsync<{ id: string }>(`
      SELECT id
      FROM dose_occurrences
      WHERE (status IN ('taken', 'skipped', 'missed') AND resolved_at IS NULL)
         OR (status = 'scheduled' AND resolved_at IS NOT NULL)
      LIMIT 1;
    `);
    if (badOccurrence) {
      return fail(
        `Medication integrity check failed: inconsistent dose status (${badOccurrence.id}).`
      );
    }

    const badConsumption = await db.getFirstAsync<{ id: string }>(`
      SELECT id
      FROM medication_stock_movements
      WHERE movement_type = 'consumed' AND change_units >= 0
      LIMIT 1;
    `);
    if (badConsumption) {
      return fail(
        `Medication integrity check failed: non-negative stock consumption (${badConsumption.id}).`
      );
    }

    return ok();
  } catch {
    return fail('Could not verify medication integrity.');
  }
}
