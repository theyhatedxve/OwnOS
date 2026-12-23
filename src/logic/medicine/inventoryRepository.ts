import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { isRefillLow, type StockMovementType } from './medicineRules';

export type MedicationInventoryView = {
  medicationId: string;
  displayName: string;
  stockUnits: number;
  thresholdUnits: number | null;
  refillEnabled: boolean;
  isLow: boolean;
};

type InventoryRow = {
  medicationId: string;
  displayName: string;
  stockUnits: number;
  thresholdUnits: number | null;
  refillEnabled: number | null;
};

export async function listMedicationInventory(): Promise<
  ActionResult<MedicationInventoryView[]>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const rows = await db.getAllAsync<InventoryRow>(`
      SELECT m.id AS medicationId, m.display_name AS displayName,
             COALESCE((
               SELECT SUM(s.change_units)
               FROM medication_stock_movements s
               WHERE s.medication_id = m.id
             ), 0) AS stockUnits,
             r.threshold_units AS thresholdUnits,
             r.enabled AS refillEnabled
      FROM medications m
      LEFT JOIN refill_rules r
        ON r.medication_id = m.id AND r.deleted_at IS NULL
      WHERE m.deleted_at IS NULL
      ORDER BY m.is_active DESC, m.display_name COLLATE NOCASE;
    `);

    return ok(
      rows.map((row) => {
        const refillEnabled = row.refillEnabled === 1;
        const threshold = row.thresholdUnits;
        const isLow =
          threshold !== null &&
          isRefillLow(row.stockUnits, threshold, refillEnabled);
        return {
          medicationId: row.medicationId,
          displayName: row.displayName,
          stockUnits: row.stockUnits,
          thresholdUnits: threshold,
          refillEnabled,
          isLow,
        };
      })
    );
  } catch {
    return fail('Could not load medication inventory.');
  }
}

export async function recordManualStockMovement(input: {
  medicationId: string;
  movementType: Extract<StockMovementType, 'restock' | 'correction' | 'discarded'>;
  units: number;
  note?: string;
}): Promise<ActionResult<string>> {
  if (!Number.isSafeInteger(input.units) || input.units === 0) {
    return fail('Enter a non-zero whole number of units.');
  }

  let changeUnits = input.units;
  if (input.movementType === 'restock') {
    if (input.units < 0) return fail('Restock units must be positive.');
    changeUnits = Math.abs(input.units);
  } else if (input.movementType === 'discarded') {
    changeUnits = -Math.abs(input.units);
  }

  const note = input.note?.trim() || null;

  return runSessionWrite(async (db) => {
    const med = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM medications WHERE id = ? AND deleted_at IS NULL;',
      input.medicationId
    );
    if (!med) return fail('Choose an existing medication.');

    const id = createRecordId();
    await db.runAsync(
      `INSERT INTO medication_stock_movements (
         id, medication_id, change_units, movement_type,
         dose_event_id, occurred_at, note
       ) VALUES (?, ?, ?, ?, NULL, ?, ?);`,
      id,
      input.medicationId,
      changeUnits,
      input.movementType,
      Date.now(),
      note
    );

    return ok(id);
  });
}

export async function saveRefillRule(input: {
  medicationId: string;
  thresholdUnits: number;
  enabled: boolean;
}): Promise<ActionResult<string>> {
  if (!Number.isSafeInteger(input.thresholdUnits) || input.thresholdUnits < 0) {
    return fail('Refill threshold must be zero or more.');
  }

  return runSessionWrite(async (db) => {
    const med = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM medications WHERE id = ? AND deleted_at IS NULL;',
      input.medicationId
    );
    if (!med) return fail('Choose an existing medication.');

    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM refill_rules WHERE medication_id = ?;',
      input.medicationId
    );

    const now = Date.now();
    if (existing) {
      await db.runAsync(
        `UPDATE refill_rules
         SET threshold_units = ?, enabled = ?, deleted_at = NULL, updated_at = ?
         WHERE id = ?;`,
        input.thresholdUnits,
        input.enabled ? 1 : 0,
        now,
        existing.id
      );
      return ok(existing.id);
    }

    const id = createRecordId();
    await db.runAsync(
      `INSERT INTO refill_rules (
         id, created_at, updated_at, medication_id, threshold_units, enabled
       ) VALUES (?, ?, ?, ?, ?, ?);`,
      id,
      now,
      now,
      input.medicationId,
      input.thresholdUnits,
      input.enabled ? 1 : 0
    );
    return ok(id);
  });
}
