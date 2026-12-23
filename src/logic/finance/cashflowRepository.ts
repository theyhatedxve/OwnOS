import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { DEFAULT_CURRENCY_CODE } from './moneyMath';
import {
  EXTRA_MONEY_ENVELOPE_NAME,
  ENVELOPE_PALETTE,
  type CashflowKind,
  type CashflowRecord,
  type LiteralEnvelopeCard,
  type EnvelopeOverviewSnapshot,
  ensureOpenPeriod,
  ensureEnvelopePeriod,
  ensureExtraMoneyEnvelope,
} from './cashflowSetup';
import {
  type IncomeAllocation,
  type IncomeEnvelopeChoice,
  readIncomeMovementTotals,
} from './incomeMovements';

export {
  EXTRA_MONEY_ENVELOPE_NAME,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  ENVELOPE_PALETTE,
  type CashflowKind,
  type CashflowRecord,
  type LiteralEnvelopeCard,
  type EnvelopeOverviewSnapshot,
} from './cashflowSetup';
export { type IncomeAllocation, type IncomeEnvelopeChoice } from './incomeMovements';
export { type SaveIncomeInput, saveIncomeRecord } from './incomeRepository';
export { type SaveExpenseInput, saveExpenseRecord, deleteCashflowRecord } from './expenseRepository';

export async function createLiteralEnvelope(
  name: string,
  colorToken: string,
  currencyCode = DEFAULT_CURRENCY_CODE
): Promise<ActionResult<string>> {
  const cleanName = name.trim();
  if (!cleanName || cleanName.length > 60) {
    return fail('Enter an envelope name (1–60 characters).');
  }
  return runSessionWrite(async (db) => {
    const id = createRecordId();
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO budget_envelopes (
         id, created_at, updated_at, name, currency_code, category_id, color_token, is_archived, sort_order
       ) VALUES (?, ?, ?, ?, ?, NULL, ?, 0, 10);`,
      id,
      now,
      now,
      cleanName,
      currencyCode,
      colorToken
    );
    const periodId = await ensureOpenPeriod(db, currencyCode);
    await ensureEnvelopePeriod(db, id, periodId);
    return ok(id);
  });
}

export async function loadLiteralEnvelopes(
  currencyCode = DEFAULT_CURRENCY_CODE
): Promise<ActionResult<EnvelopeOverviewSnapshot>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    // Ensure Extra Money exists on first open
    await runSessionWrite(async (wdb) => {
      const extraId = await ensureExtraMoneyEnvelope(wdb, currencyCode);
      const periodId = await ensureOpenPeriod(wdb, currencyCode);
      await ensureEnvelopePeriod(wdb, extraId, periodId);
      return ok(extraId);
    });

    const rows = await db.getAllAsync<{
      id: string;
      name: string;
      currencyCode: string;
      colorToken: string | null;
      allocatedMinor: number;
      spentMinor: number;
    }>(
      `SELECT
         e.id,
         e.name,
         e.currency_code AS currencyCode,
         e.color_token AS colorToken,
         COALESCE((
           SELECT SUM(ep.opening_rollover_minor)
           FROM envelope_periods ep
           WHERE ep.envelope_id = e.id AND ep.deleted_at IS NULL
         ), 0)
         + COALESCE((
           SELECT SUM(m.amount_minor)
           FROM envelope_movements m
           JOIN envelope_periods ep ON ep.id = m.envelope_period_id
           WHERE ep.envelope_id = e.id AND ep.deleted_at IS NULL
         ), 0) AS allocatedMinor,
         COALESCE((
           SELECT SUM(s.amount_minor)
           FROM transaction_splits s
           JOIN financial_transactions t ON t.id = s.transaction_id
           JOIN envelope_periods ep ON ep.id = s.envelope_period_id
           WHERE ep.envelope_id = e.id
             AND ep.deleted_at IS NULL
             AND t.deleted_at IS NULL
             AND t.status = 'posted'
             AND t.transaction_type = 'expense'
         ), 0) AS spentMinor
       FROM budget_envelopes e
       WHERE e.deleted_at IS NULL AND e.is_archived = 0 AND e.currency_code = ?
       ORDER BY CASE WHEN lower(e.name) = lower(?) THEN 0 ELSE 1 END ASC, e.created_at ASC;`,
      currencyCode,
      EXTRA_MONEY_ENVELOPE_NAME
    );

    const envelopes: LiteralEnvelopeCard[] = rows.map((row, idx) => {
      const allocatedMinor = Number(row.allocatedMinor) || 0;
      const spentMinor = Number(row.spentMinor) || 0;
      const isExtraMoney =
        row.name.toLowerCase() === EXTRA_MONEY_ENVELOPE_NAME.toLowerCase();
      return {
        id: row.id,
        name: row.name,
        currencyCode: row.currencyCode,
        colorToken:
          row.colorToken || ENVELOPE_PALETTE[idx % ENVELOPE_PALETTE.length],
        isExtraMoney,
        allocatedMinor,
        spentMinor,
        balanceMinor: allocatedMinor - spentMinor,
      };
    });

    const totalBalanceMinor = envelopes.reduce(
      (sum, env) => sum + env.balanceMinor,
      0
    );

    return ok({
      currencyCode,
      totalBalanceMinor,
      envelopes,
    });
  } catch {
    return fail('Could not load envelopes.');
  }
}

export async function listIncomeEnvelopeChoices(): Promise<
  ActionResult<IncomeEnvelopeChoice[]>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const choices = await db.getAllAsync<IncomeEnvelopeChoice>(
      `SELECT id, name, currency_code AS currencyCode,
              COALESCE(color_token, ?) AS colorToken
       FROM budget_envelopes
       WHERE deleted_at IS NULL AND is_archived = 0
         AND LOWER(name) <> LOWER(?)
       ORDER BY name COLLATE NOCASE, id;`,
      ENVELOPE_PALETTE[0],
      EXTRA_MONEY_ENVELOPE_NAME
    );
    return ok(choices);
  } catch {
    return fail('Could not load income envelopes.');
  }
}

export async function listCashflowRecords(
  kind: CashflowKind
): Promise<ActionResult<CashflowRecord[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const rows = await db.getAllAsync<{
      id: string;
      source: string | null;
      amountMinor: number;
      currencyCode: string;
      categoryName: string | null;
      occurredAt: number;
      notes: string | null;
      envelopeName: string | null;
    }>(
      `SELECT
         t.id,
         t.merchant AS source,
         t.amount_minor AS amountMinor,
         t.currency_code AS currencyCode,
         (SELECT c.name FROM transaction_splits s
           JOIN financial_categories c ON c.id = s.category_id
           WHERE s.transaction_id = t.id LIMIT 1) AS categoryName,
         t.occurred_at AS occurredAt,
         t.memo AS notes,
         (SELECT e.name FROM transaction_splits s
           JOIN envelope_periods ep ON ep.id = s.envelope_period_id
           JOIN budget_envelopes e ON e.id = ep.envelope_id
           WHERE s.transaction_id = t.id LIMIT 1) AS envelopeName
       FROM financial_transactions t
       WHERE t.deleted_at IS NULL
         AND t.status = 'posted'
         AND t.transaction_type = ?
         AND t.source_kind != 'reversal'
       ORDER BY t.occurred_at DESC, t.created_at DESC;`,
      kind
    );

    const allocationsByIncome = new Map<string, Map<string, IncomeAllocation>>();
    if (kind === 'income') {
      for (const row of await readIncomeMovementTotals(db)) {
        if (row.name.toLowerCase() === EXTRA_MONEY_ENVELOPE_NAME.toLowerCase()) continue;
        const allocations = allocationsByIncome.get(row.incomeId) ?? new Map();
        const previousAmount = allocations.get(row.envelopeId)?.amountMinor ?? 0;
        allocations.set(row.envelopeId, {
          envelopeId: row.envelopeId,
          name: row.name,
          amountMinor: previousAmount + row.amountMinor,
        });
        allocationsByIncome.set(row.incomeId, allocations);
      }
    }

    return ok(
      rows.map((row) => ({
        id: row.id,
        kind,
        source: row.source?.trim() || row.categoryName || (kind === 'income' ? 'Income' : 'Expense'),
        amountMinor: Number(row.amountMinor) || 0,
        currencyCode: row.currencyCode || DEFAULT_CURRENCY_CODE,
        categoryName: row.categoryName || 'Other',
        occurredAt: row.occurredAt,
        notes: row.notes || '',
        envelopeName: row.envelopeName ?? null,
        incomeAllocations: Array.from(
          allocationsByIncome.get(row.id)?.values() ?? []
        ).filter((allocation) => allocation.amountMinor > 0),
      }))
    );
  } catch {
    return fail(`Could not load ${kind} records.`);
  }
}
