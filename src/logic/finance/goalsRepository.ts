import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import type { SavingsGoalStatus } from './financeTypes';
import { normalizeCurrencyCode } from './ledgerRules';
import { isValidMinorInt } from './moneyMath';

export type SavingsGoalView = {
  id: string;
  name: string;
  targetMinor: number;
  savedMinor: number;
  remainingMinor: number;
  percentComplete: number;
  currencyCode: string;
  targetDate: string | null;
  status: SavingsGoalStatus;
  linkedEnvelopeId: string | null;
  linkedEnvelopeName: string | null;
};

type GoalRow = {
  id: string;
  name: string;
  targetMinor: number;
  savedMinor: number;
  currencyCode: string;
  targetDate: string | null;
  status: SavingsGoalStatus;
  linkedEnvelopeId: string | null;
  linkedEnvelopeName: string | null;
};

export async function listSavingsGoals(): Promise<ActionResult<SavingsGoalView[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const rows = await db.getAllAsync<GoalRow>(`
      SELECT g.id, g.name, g.target_minor AS targetMinor,
             g.currency_code AS currencyCode, g.target_date AS targetDate,
             g.status, g.linked_envelope_id AS linkedEnvelopeId,
             e.name AS linkedEnvelopeName,
             COALESCE((
               SELECT SUM(m.amount_minor)
               FROM goal_movements m
               WHERE m.goal_id = g.id
             ), 0) AS savedMinor
      FROM savings_goals g
      LEFT JOIN budget_envelopes e ON e.id = g.linked_envelope_id
      WHERE g.deleted_at IS NULL AND g.status != 'archived'
      ORDER BY CASE g.status WHEN 'active' THEN 0 ELSE 1 END,
               g.target_date IS NULL, g.target_date ASC, g.name COLLATE NOCASE;
    `);

    return ok(
      rows.map((row) => {
        const remainingMinor = Math.max(0, row.targetMinor - row.savedMinor);
        const percentComplete =
          row.targetMinor > 0
            ? Math.min(
                100,
                Math.max(0, Math.trunc((row.savedMinor * 100) / row.targetMinor))
              )
            : 0;
        return {
          ...row,
          remainingMinor,
          percentComplete,
        };
      })
    );
  } catch {
    return fail('Could not load savings goals.');
  }
}

export async function createSavingsGoal(input: {
  name: string;
  targetMinor: number;
  currencyCode: string;
  targetDate?: string;
  linkedEnvelopeId?: string;
}): Promise<ActionResult<string>> {
  const name = input.name.trim();
  if (!name || name.length > 120) {
    return fail('Enter a goal name of 1 to 120 characters.');
  }

  const currency = normalizeCurrencyCode(input.currencyCode);
  if (!currency.ok) return currency;

  if (!isValidMinorInt(input.targetMinor) || input.targetMinor <= 0) {
    return fail('Target amount must be greater than zero.');
  }

  const targetDate = input.targetDate?.trim() || null;
  if (targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
    return fail('Enter target date in YYYY-MM-DD format or leave blank.');
  }

  const linkedEnvelopeId = input.linkedEnvelopeId?.trim() || null;

  return runSessionWrite(async (db) => {
    if (linkedEnvelopeId) {
      const envelope = await db.getFirstAsync<{ currencyCode: string }>(
        `SELECT currency_code AS currencyCode
         FROM budget_envelopes
         WHERE id = ? AND is_archived = 0 AND deleted_at IS NULL;`,
        linkedEnvelopeId
      );
      if (!envelope) return fail('Choose an active linked envelope.');
      if (envelope.currencyCode !== currency.data) {
        return fail(
          `Linked envelope currency (${envelope.currencyCode}) must match ${currency.data}.`
        );
      }
    }

    const id = createRecordId();
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO savings_goals (
         id, created_at, updated_at, name, target_minor,
         currency_code, target_date, status, linked_envelope_id
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?);`,
      id,
      now,
      now,
      name,
      input.targetMinor,
      currency.data,
      targetDate,
      linkedEnvelopeId
    );
    return ok(id);
  });
}

export async function recordGoalMovement(input: {
  goalId: string;
  amountMinor: number;
  note?: string;
}): Promise<ActionResult<string>> {
  if (!isValidMinorInt(input.amountMinor) || input.amountMinor === 0) {
    return fail('Enter a non-zero movement amount.');
  }

  const note = input.note?.trim() || null;

  return runSessionWrite(async (db) => {
    const goal = await db.getFirstAsync<{
      id: string;
      targetMinor: number;
      status: SavingsGoalStatus;
    }>(
      `SELECT id, target_minor AS targetMinor, status
       FROM savings_goals
       WHERE id = ? AND deleted_at IS NULL;`,
      input.goalId
    );
    if (!goal || goal.status === 'archived') {
      return fail('Savings goal not found.');
    }

    const now = Date.now();
    const movementId = createRecordId();
    await db.runAsync(
      `INSERT INTO goal_movements (
         id, goal_id, amount_minor, occurred_at, note
       ) VALUES (?, ?, ?, ?, ?);`,
      movementId,
      goal.id,
      input.amountMinor,
      now,
      note
    );

    const totalRow = await db.getFirstAsync<{ savedMinor: number }>(
      'SELECT COALESCE(SUM(amount_minor), 0) AS savedMinor FROM goal_movements WHERE goal_id = ?;',
      goal.id
    );
    const savedMinor = Number(totalRow?.savedMinor) || 0;
    const nextStatus: SavingsGoalStatus =
      savedMinor >= goal.targetMinor ? 'completed' : 'active';

    if (nextStatus !== goal.status) {
      await db.runAsync(
        'UPDATE savings_goals SET status = ?, updated_at = ? WHERE id = ?;',
        nextStatus,
        now,
        goal.id
      );
    }

    return ok(movementId);
  });
}

export async function archiveSavingsGoal(
  goalId: string
): Promise<ActionResult<string>> {
  return runSessionWrite(async (db) => {
    const result = await db.runAsync(
      `UPDATE savings_goals
       SET status = 'archived', updated_at = ?
       WHERE id = ? AND deleted_at IS NULL;`,
      Date.now(),
      goalId
    );
    return result.changes === 1 ? ok(goalId) : fail('Savings goal not found.');
  });
}
