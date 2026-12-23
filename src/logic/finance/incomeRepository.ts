import type { SQLiteDatabase } from 'expo-sqlite';

import { runSessionWrite } from '../auth/authService';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { isValidMinorInt } from './moneyMath';
import {
  EXTRA_MONEY_ENVELOPE_NAME,
  currentMonthBounds,
  ensureDefaultAccount,
  ensureCategory,
  ensureOpenPeriod,
  ensureEnvelopePeriod,
  ensureExtraMoneyEnvelope,
} from './cashflowSetup';
import { readIncomeMovementTotals, appendIncomeMovement } from './incomeMovements';

export type SaveIncomeInput = {
  id?: string;
  source: string;
  amountMinor: number;
  currencyCode: string;
  categoryName: string;
  occurredAt: number;
  notes: string;
  accountId?: string | null;
  allocations: { envelopeId: string; amountMinor: number }[];
};

async function resolveIncomePeriod(
  db: SQLiteDatabase,
  currencyCode: string,
  occurredAt: number
): Promise<ActionResult<string>> {
  const date = new Date(occurredAt);
  const bounds = currentMonthBounds(date);
  const periods = await db.getAllAsync<{
    id: string;
    status: string;
    startDate: string;
    endDate: string;
  }>(
    `SELECT id, status, start_date AS startDate, end_date AS endDate
     FROM budget_periods
     WHERE deleted_at IS NULL AND currency_code = ?
       AND start_date <= ? AND end_date >= ?
     LIMIT 2;`,
    currencyCode,
    bounds.endDate,
    bounds.startDate
  );
  const period = periods[0];
  if (!period) return ok(await ensureOpenPeriod(db, currencyCode, date));

  if (periods.length > 1 || period.startDate !== bounds.startDate ||
      period.endDate !== bounds.endDate) {
    return fail('Another budget period overlaps this month.');
  }
  if (period.status !== 'open') {
    return fail('Income cannot be allocated to a closed budget month.');
  }
  return ok(period.id);
}

export async function saveIncomeRecord(
  input: SaveIncomeInput
): Promise<ActionResult<string>> {
  if (!isValidMinorInt(input.amountMinor) || input.amountMinor <= 0) {
    return fail('Enter a valid amount greater than zero.');
  }
  if (!Number.isFinite(new Date(input.occurredAt).getTime())) {
    return fail('Enter a valid income date.');
  }

  const requested = new Map<string, number>();
  let allocatedMinor = 0;
  for (const allocation of input.allocations) {
    if (!isValidMinorInt(allocation.amountMinor) || allocation.amountMinor < 0) {
      return fail('Enter a valid amount for each envelope.');
    }
    allocatedMinor += allocation.amountMinor;
    if (allocatedMinor > input.amountMinor) {
      return fail('Envelope allocations cannot exceed the total income amount.');
    }
    if (allocation.amountMinor > 0) {
      const previous = requested.get(allocation.envelopeId) ?? 0;
      requested.set(allocation.envelopeId, previous + allocation.amountMinor);
    }
  }

  return runSessionWrite(async (db) => {
    const existing = input.id
      ? await db.getFirstAsync<{
          currencyCode: string;
          occurredAt: number;
          requestKey: string;
        }>(
          `SELECT currency_code AS currencyCode, occurred_at AS occurredAt,
                  idempotency_key AS requestKey
           FROM financial_transactions
           WHERE id = ? AND transaction_type = 'income'
             AND status = 'posted' AND deleted_at IS NULL
             AND source_kind <> 'reversal';`,
          input.id
        )
      : null;

    if (input.id && !existing) return fail('Income record not found.');
    if (existing && existing.currencyCode !== input.currencyCode) {
      return fail('The currency of saved income cannot be changed.');
    }

    const id = input.id ?? createRecordId();
    const previous = existing ? await readIncomeMovementTotals(db, id) : [];
    if (previous.some((row) => row.isClosed === 1)) {
      return fail('This income affects a closed budget month.');
    }
    if (previous.some((row) => row.currencyCode !== input.currencyCode)) {
      return fail('This income has allocations in another currency.');
    }

    const now = Date.now();
    const source = input.source.trim() || input.categoryName;
    const memo = input.notes.trim() || null;
    const categoryId = await ensureCategory(db, input.categoryName, 'income');
    const managesAllocations = !existing || existing.requestKey.startsWith('inc_')
      || previous.length > 0 || requested.size > 0;

    const changes = new Map<string, number>();
    for (const row of previous) {
      changes.set(row.envelopePeriodId, -row.amountMinor);
    }

    if (managesAllocations) {
      const originalPeriods = new Set(previous.map((row) => row.budgetPeriodId));
      const sameMonth = existing &&
        currentMonthBounds(new Date(existing.occurredAt)).label ===
        currentMonthBounds(new Date(input.occurredAt)).label;
      const firstAllocation = previous[0];
      const period = sameMonth && originalPeriods.size === 1 && firstAllocation
        ? ok(firstAllocation.budgetPeriodId)
        : await resolveIncomePeriod(db, input.currencyCode, input.occurredAt);
      if (!period.ok) return period;

      for (const envelopeId of requested.keys()) {
        const saved = previous.some((row) => row.envelopeId === envelopeId);
        const envelope = await db.getFirstAsync<{ id: string }>(
          `SELECT id FROM budget_envelopes
           WHERE id = ? AND currency_code = ? AND LOWER(name) <> LOWER(?)
             AND (? = 1 OR (deleted_at IS NULL AND is_archived = 0));`,
          envelopeId,
          input.currencyCode,
          EXTRA_MONEY_ENVELOPE_NAME,
          saved ? 1 : 0
        );
        if (!envelope) return fail('Choose an envelope in the income currency.');
      }

      const remainder = input.amountMinor - allocatedMinor;
      if (remainder > 0) {
        const extraId = await ensureExtraMoneyEnvelope(db, input.currencyCode);
        requested.set(extraId, remainder);
      }

      for (const [envelopeId, amountMinor] of requested) {
        const envelopePeriodId = await ensureEnvelopePeriod(db, envelopeId, period.data);
        changes.set(envelopePeriodId, (changes.get(envelopePeriodId) ?? 0) + amountMinor);
      }
    }

    if (existing) {
      if (input.accountId) {
        await db.runAsync(
          `UPDATE financial_transactions
           SET updated_at = ?, account_id = ?, amount_minor = ?, occurred_at = ?, merchant = ?, memo = ?
           WHERE id = ?;`,
          now, input.accountId, input.amountMinor, input.occurredAt, source, memo, id
        );
        await db.runAsync(
          'UPDATE ledger_entries SET account_id = ?, signed_amount_minor = ? WHERE transaction_id = ?;',
          input.accountId, input.amountMinor, id
        );
      } else {
        await db.runAsync(
          `UPDATE financial_transactions
           SET updated_at = ?, amount_minor = ?, occurred_at = ?, merchant = ?, memo = ?
           WHERE id = ?;`,
          now, input.amountMinor, input.occurredAt, source, memo, id
        );
        await db.runAsync(
          'UPDATE ledger_entries SET signed_amount_minor = ? WHERE transaction_id = ?;',
          input.amountMinor, id
        );
      }
      await db.runAsync(
        `UPDATE transaction_splits SET category_id = ?, amount_minor = ?, memo = ?
         WHERE transaction_id = ?;`,
        categoryId, input.amountMinor, memo, id
      );
    } else {
      const accountId =
        input.accountId || (await ensureDefaultAccount(db, input.currencyCode));
      await db.runAsync(
        `INSERT INTO financial_transactions (
           id, created_at, updated_at, account_id, transaction_type, status,
           amount_minor, currency_code, occurred_at, memo, merchant,
           source_kind, idempotency_key
         ) VALUES (?, ?, ?, ?, 'income', 'posted', ?, ?, ?, ?, ?, 'manual', ?);`,
        id, now, now, accountId, input.amountMinor, input.currencyCode,
        input.occurredAt, memo, source, `inc_${id}`
      );
      await db.runAsync(
        `INSERT INTO ledger_entries (
           id, transaction_id, account_id, signed_amount_minor, currency_code, created_at
         ) VALUES (?, ?, ?, ?, ?, ?);`,
        createRecordId(), id, accountId, input.amountMinor, input.currencyCode, now
      );
      await db.runAsync(
        `INSERT INTO transaction_splits (
           id, transaction_id, category_id, amount_minor, memo, sort_order
         ) VALUES (?, ?, ?, ?, ?, 0);`,
        createRecordId(), id, categoryId, input.amountMinor, memo
      );
    }

    for (const [envelopePeriodId, amountMinor] of changes) {
      if (amountMinor === 0) continue;
      await appendIncomeMovement(
        db, id, envelopePeriodId, existing ? 'adjustment' : 'allocate',
        amountMinor, existing ? now : input.occurredAt
      );
    }

    return ok(id);
  });
}
