import type { SQLiteDatabase } from 'expo-sqlite';

import { runSessionWrite } from '../auth/authService';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import {
  buildBudgetChange,
  buildPeriodRolloverPlan,
  nextBudgetMonth,
  parseBudgetSelection,
  type BudgetChange,
  type BudgetSelection,
} from './budgetRules';
import type { BudgetEnvelope } from './envelopeRepository';
import type { PlannedEnvelopeMovement } from './financeTypes';
import {
  buildEnvelopeTransferPair,
  computeAccountBalanceMinor,
  computeAvailableToBudgetMinor,
  computeEnvelopeAvailableMinor,
} from './ledgerRules';
import { sumMinor } from './moneyMath';

type Period = {
  id: string;
  status: 'open' | 'closed';
};

type EnvelopeBalanceRow = {
  id: string;
  envelopeId: string;
  periodId: string;
  periodStatus: 'open' | 'closed';
  openingMinor: number;
  allocatedMinor: number;
  spentMinor: number;
};

export type BudgetEnvelopeBalance = BudgetEnvelope & {
  allocatedMinor: number;
  spentMinor: number;
  remainingMinor: number;
  openingMinor: number;
};

export type BudgetSnapshot = {
  selection: BudgetSelection;
  period: Period | null;
  totalFundsMinor: number;
  availableMinor: number;
  envelopes: BudgetEnvelopeBalance[];
};

function findPeriod(
  db: SQLiteDatabase,
  selection: BudgetSelection
) {
  return db.getFirstAsync<Period>(
    `SELECT id, status
     FROM budget_periods
     WHERE start_date = ?
       AND end_date = ?
       AND currency_code = ?
       AND deleted_at IS NULL;`,
    selection.startDate,
    selection.endDate,
    selection.currencyCode
  );
}

async function readSnapshot(
  db: SQLiteDatabase,
  selection: BudgetSelection
): Promise<ActionResult<BudgetSnapshot>> {
  const period = await findPeriod(db, selection);

  const accounts = await db.getAllAsync<{
    openingMinor: number;
    postedMinor: number;
  }>(
    `SELECT
       a.opening_balance_minor AS openingMinor,
       COALESCE((
         SELECT SUM(e.signed_amount_minor)
         FROM ledger_entries e
         JOIN financial_transactions t
           ON t.id = e.transaction_id
         WHERE e.account_id = a.id
           AND t.status = 'posted'
           AND t.deleted_at IS NULL
       ), 0) AS postedMinor
     FROM financial_accounts a
     WHERE a.currency_code = ?
       AND a.include_in_budget = 1
       AND a.deleted_at IS NULL;`,
    selection.currencyCode
  );

  const accountBalances: number[] = [];

  for (const account of accounts) {
    const balance = computeAccountBalanceMinor(
      account.openingMinor,
      [account.postedMinor]
    );
    if (!balance.ok) return balance;
    accountBalances.push(balance.data);
  }

  const rows = await db.getAllAsync<EnvelopeBalanceRow>(
    `SELECT
       ep.id,
       ep.envelope_id AS envelopeId,
       ep.budget_period_id AS periodId,
       p.status AS periodStatus,
       ep.opening_rollover_minor AS openingMinor,
       COALESCE((
         SELECT SUM(m.amount_minor)
         FROM envelope_movements m
         WHERE m.envelope_period_id = ep.id
       ), 0) AS allocatedMinor,
       COALESCE((
         SELECT SUM(s.amount_minor)
         FROM transaction_splits s
         JOIN financial_transactions t
           ON t.id = s.transaction_id
         WHERE s.envelope_period_id = ep.id
           AND t.transaction_type = 'expense'
           AND t.status = 'posted'
           AND t.deleted_at IS NULL
       ), 0) AS spentMinor
     FROM envelope_periods ep
     JOIN budget_periods p
       ON p.id = ep.budget_period_id
     WHERE p.currency_code = ?
       AND p.deleted_at IS NULL
       AND ep.deleted_at IS NULL;`,
    selection.currencyCode
  );

  const remainingById = new Map<string, number>();
  const commitments: number[] = [];

  for (const row of rows) {
    const balance = computeEnvelopeAvailableMinor(
      row.openingMinor,
      [row.allocatedMinor],
      [row.spentMinor]
    );
    if (!balance.ok) return balance;

    remainingById.set(row.id, balance.data.availableMinor);

    if (row.periodStatus === 'open') {
      commitments.push(balance.data.availableMinor);
    }
  }

  const totalFunds = sumMinor(accountBalances);
  if (!totalFunds.ok) return totalFunds;

  const available = computeAvailableToBudgetMinor(
    accountBalances,
    commitments
  );
  if (!available.ok) return available;

  const envelopes = await db.getAllAsync<BudgetEnvelope>(
    `SELECT
       id,
       name,
       currency_code AS currencyCode,
       category_id AS categoryId
     FROM budget_envelopes
     WHERE currency_code = ?
       AND is_archived = 0
       AND deleted_at IS NULL
     ORDER BY sort_order, name COLLATE NOCASE, id;`,
    selection.currencyCode
  );

  return ok({
    selection,
    period,
    totalFundsMinor: totalFunds.data,
    availableMinor: available.data,
    envelopes: envelopes.map((envelope) => {
      const row = rows.find(
        (item) =>
          item.periodId === period?.id &&
          item.envelopeId === envelope.id
      );

      return {
        ...envelope,
        allocatedMinor: row?.allocatedMinor ?? 0,
        spentMinor: row?.spentMinor ?? 0,
        openingMinor: row?.openingMinor ?? 0,
        remainingMinor: row
          ? remainingById.get(row.id) ?? 0
          : 0,
      };
    }),
  });
}

export async function loadBudget(
  month: string,
  currencyCode: string
): Promise<ActionResult<BudgetSnapshot>> {
  const selection = parseBudgetSelection(month, currencyCode);
  if (!selection.ok) return selection;

  // A private connection gives all projections one consistent snapshot.
  return runSessionWrite((db) =>
    readSnapshot(db, selection.data)
  );
}

export async function createBudgetPeriod(
  month: string,
  currencyCode: string
): Promise<ActionResult<string>> {
  const selection = parseBudgetSelection(month, currencyCode);
  if (!selection.ok) return selection;

  return runSessionWrite(async (db) => {
    const selected = selection.data;
    const existing = await findPeriod(db, selected);

    if (existing) {
      return existing.status === 'open'
        ? ok(existing.id)
        : fail('This budget period is closed.');
    }

    const overlap = await db.getFirstAsync<{ id: string }>(
      `SELECT id
       FROM budget_periods
       WHERE currency_code = ?
         AND deleted_at IS NULL
         AND start_date <= ?
         AND end_date >= ?
       LIMIT 1;`,
      selected.currencyCode,
      selected.endDate,
      selected.startDate
    );

    if (overlap) {
      return fail('Another budget period overlaps this month.');
    }

    const id = createRecordId();
    const now = Date.now();

    await db.runAsync(
      `INSERT INTO budget_periods (
         id, created_at, updated_at, label,
         start_date, end_date, currency_code
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      id,
      now,
      now,
      selected.month,
      selected.startDate,
      selected.endDate,
      selected.currencyCode
    );

    return ok(id);
  });
}

async function ensureEnvelopePeriod(
  db: SQLiteDatabase,
  envelopeId: string,
  periodId: string
): Promise<string> {
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id
     FROM envelope_periods
     WHERE envelope_id = ?
       AND budget_period_id = ?
       AND deleted_at IS NULL;`,
    envelopeId,
    periodId
  );

  if (existing) return existing.id;

  const id = createRecordId();
  const now = Date.now();

  await db.runAsync(
    `INSERT INTO envelope_periods (
       id, created_at, updated_at,
       envelope_id, budget_period_id
     ) VALUES (?, ?, ?, ?, ?);`,
    id,
    now,
    now,
    envelopeId,
    periodId
  );

  return id;
}

export async function saveBudgetChange(
  month: string,
  currencyCode: string,
  requestId: string,
  change: BudgetChange
): Promise<ActionResult<string>> {
  const selection = parseBudgetSelection(month, currencyCode);
  if (!selection.ok) return selection;

  const planned = buildBudgetChange(change);
  if (!planned.ok) return planned;

  if (!/^[A-Za-z0-9_-]{1,120}$/.test(requestId)) {
    return fail('Invalid allocation request ID.');
  }

  const group = `budget:${requestId}`;
  const signature = JSON.stringify({
    selection: selection.data,
    kind: change.kind,
    lines: planned.data,
  });

  return runSessionWrite(async (db) => {
    const previous = await db.getAllAsync<{ memo: string | null }>(
      `SELECT memo
       FROM envelope_movements
       WHERE source_id = ?;`,
      group
    );

    if (previous.length > 0) {
      const matches =
        previous.length === planned.data.length &&
        previous.every((row) => row.memo === signature);

      return matches
        ? ok(group)
        : fail('This allocation request already has different details.');
    }

    const loaded = await readSnapshot(db, selection.data);
    if (!loaded.ok) return loaded;

    const snapshot = loaded.data;
    const period = snapshot.period;

    if (!period || period.status !== 'open') {
      return fail('Create an open budget period first.');
    }

    for (const line of planned.data) {
      const envelope = snapshot.envelopes.find(
        (item) => item.id === line.envelopeId
      );

      if (!envelope) {
        return fail('Choose active envelopes in this currency.');
      }

      if (
        line.amountMinor < 0 &&
        envelope.remainingMinor < -line.amountMinor
      ) {
        return fail('The source envelope has insufficient remaining funds.');
      }
    }

    if (change.kind !== 'transfer') {
      const total = sumMinor(
        planned.data.map((line) => line.amountMinor)
      );
      if (!total.ok) return total;

      if (total.data > snapshot.availableMinor) {
        return fail('The allocation exceeds available budget funds.');
      }
    }

    const periodIds: string[] = [];

    for (const line of planned.data) {
      periodIds.push(
        await ensureEnvelopePeriod(
          db,
          line.envelopeId,
          period.id
        )
      );
    }

    const now = Date.now();
    let movements: PlannedEnvelopeMovement[];

    if (change.kind === 'transfer') {
      const sourceId = periodIds[0];
      const destinationId = periodIds[1];

      if (!sourceId || !destinationId) {
        return fail('Both envelope periods are required.');
      }

      const transfer = buildEnvelopeTransferPair({
        sourceEnvelopePeriodId: sourceId,
        destinationEnvelopePeriodId: destinationId,
        amountMinor: change.amountMinor,
        occurredAt: now,
        transferGroupId: group,
        idempotencyKeyBase: group,
      });
      if (!transfer.ok) return transfer;

      movements = transfer.data;
    } else {
      movements = planned.data.map((line, index) => ({
        envelopePeriodId: periodIds[index] ?? '',
        movementType: 'allocate',
        amountMinor: line.amountMinor,
        occurredAt: now,
        sourceId: group,
        transferGroupId: null,
        memo: signature,
        idempotencyKey: `${group}:${index}`,
      }));
    }

    for (const movement of movements) {
      await db.runAsync(
        `INSERT INTO envelope_movements (
           id, envelope_period_id, movement_type, amount_minor,
           occurred_at, source_id, transfer_group_id,
           memo, idempotency_key
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        createRecordId(),
        movement.envelopePeriodId,
        movement.movementType,
        movement.amountMinor,
        movement.occurredAt,
        group,
        movement.transferGroupId,
        signature,
        movement.idempotencyKey
      );
    }

    return ok(group);
  });
}

export type ClosePeriodRolloverResult = {
  closedPeriodId: string;
  nextPeriodId: string;
  nextMonth: string;
  rolledPositiveMinor: number;
  carriedDeficitMinor: number;
  envelopeCount: number;
};

export async function closeBudgetPeriodAndRollover(
  month: string,
  currencyCode: string
): Promise<ActionResult<ClosePeriodRolloverResult>> {
  const currentSelection = parseBudgetSelection(month, currencyCode);
  if (!currentSelection.ok) return currentSelection;

  const nextMonth = nextBudgetMonth(currentSelection.data.month);
  if (!nextMonth.ok) return nextMonth;

  const nextSelection = parseBudgetSelection(
    nextMonth.data,
    currentSelection.data.currencyCode
  );
  if (!nextSelection.ok) return nextSelection;

  return runSessionWrite(async (db) => {
    const loaded = await readSnapshot(db, currentSelection.data);
    if (!loaded.ok) return loaded;

    const currentPeriod = loaded.data.period;
    if (!currentPeriod) {
      return fail('Create an open budget period first.');
    }

    if (currentPeriod.status === 'closed') {
      return fail('This budget period is already closed.');
    }

    const plan = buildPeriodRolloverPlan(loaded.data.envelopes);
    if (!plan.ok) return plan;

    const now = Date.now();
    await db.runAsync(
      `UPDATE budget_periods
       SET status = 'closed', updated_at = ?
       WHERE id = ? AND status = 'open' AND deleted_at IS NULL;`,
      now,
      currentPeriod.id
    );

    const existingNext = await findPeriod(db, nextSelection.data);
    let nextPeriodId: string;

    if (existingNext) {
      if (existingNext.status === 'closed') {
        return fail('The next month budget period is already closed.');
      }
      nextPeriodId = existingNext.id;
    } else {
      const overlap = await db.getFirstAsync<{ id: string }>(
        `SELECT id
         FROM budget_periods
         WHERE currency_code = ?
           AND deleted_at IS NULL
           AND start_date <= ?
           AND end_date >= ?
         LIMIT 1;`,
        nextSelection.data.currencyCode,
        nextSelection.data.endDate,
        nextSelection.data.startDate
      );

      if (overlap) {
        return fail('Another budget period overlaps the next month.');
      }

      nextPeriodId = createRecordId();
      await db.runAsync(
        `INSERT INTO budget_periods (
           id, created_at, updated_at, label,
           start_date, end_date, currency_code
         ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        nextPeriodId,
        now,
        now,
        nextSelection.data.month,
        nextSelection.data.startDate,
        nextSelection.data.endDate,
        nextSelection.data.currencyCode
      );
    }

    for (const line of plan.data.lines) {
      const existingEnvelopePeriod = await db.getFirstAsync<{
        id: string;
        openingMinor: number;
      }>(
        `SELECT id, opening_rollover_minor AS openingMinor
         FROM envelope_periods
         WHERE envelope_id = ?
           AND budget_period_id = ?
           AND deleted_at IS NULL;`,
        line.envelopeId,
        nextPeriodId
      );

      if (existingEnvelopePeriod) {
        if (existingEnvelopePeriod.openingMinor !== 0) {
          return fail(
            'Rollover has already been applied to one or more envelopes in the next month.'
          );
        }

        await db.runAsync(
          `UPDATE envelope_periods
           SET opening_rollover_minor = ?, updated_at = ?
           WHERE id = ?;`,
          line.openingRolloverMinor,
          now,
          existingEnvelopePeriod.id
        );
      } else {
        await db.runAsync(
          `INSERT INTO envelope_periods (
             id, created_at, updated_at, envelope_id,
             budget_period_id, opening_rollover_minor
           ) VALUES (?, ?, ?, ?, ?, ?);`,
          createRecordId(),
          now,
          now,
          line.envelopeId,
          nextPeriodId,
          line.openingRolloverMinor
        );
      }
    }

    return ok({
      closedPeriodId: currentPeriod.id,
      nextPeriodId,
      nextMonth: nextSelection.data.month,
      rolledPositiveMinor: plan.data.totalPositiveRolloverMinor,
      carriedDeficitMinor: plan.data.totalCarriedDeficitMinor,
      envelopeCount: plan.data.lines.length,
    });
  });
}
