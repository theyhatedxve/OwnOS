import type { SQLiteDatabase } from 'expo-sqlite';

import { createRecordId } from '../utils/id';

export type IncomeAllocation = {
  envelopeId: string;
  name: string;
  amountMinor: number;
};

export type IncomeEnvelopeChoice = {
  id: string;
  name: string;
  currencyCode: string;
  colorToken: string;
};

type IncomeMovementTotal = IncomeAllocation & {
  incomeId: string;
  envelopePeriodId: string;
  budgetPeriodId: string;
  currencyCode: string;
  isClosed: 0 | 1;
};

export function readIncomeMovementTotals(
  db: SQLiteDatabase,
  incomeId: string | null = null
) {
  return db.getAllAsync<IncomeMovementTotal>(
    `SELECT m.source_id AS incomeId,
            ep.id AS envelopePeriodId,
            ep.budget_period_id AS budgetPeriodId,
            e.id AS envelopeId, e.name,
            p.currency_code AS currencyCode,
            CASE WHEN p.status <> 'open'
                   OR p.deleted_at IS NOT NULL
                   OR ep.deleted_at IS NOT NULL THEN 1 ELSE 0 END AS isClosed,
            SUM(m.amount_minor) AS amountMinor
     FROM envelope_movements m
     JOIN envelope_periods ep ON ep.id = m.envelope_period_id
     JOIN budget_periods p ON p.id = ep.budget_period_id
     JOIN budget_envelopes e ON e.id = ep.envelope_id
     JOIN financial_transactions t ON t.id = m.source_id
     WHERE t.transaction_type = 'income' AND t.status = 'posted'
       AND t.deleted_at IS NULL
       AND (? IS NULL OR t.id = ?)
     GROUP BY m.source_id, ep.id
     HAVING SUM(m.amount_minor) <> 0;`,
    incomeId,
    incomeId
  );
}

export async function appendIncomeMovement(
  db: SQLiteDatabase,
  incomeId: string,
  envelopePeriodId: string,
  kind: 'allocate' | 'adjustment' | 'release',
  amountMinor: number,
  occurredAt: number
) {
  const id = createRecordId();
  await db.runAsync(
    `INSERT INTO envelope_movements (
       id, envelope_period_id, movement_type, amount_minor,
       occurred_at, source_id, idempotency_key
     ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
    id,
    envelopePeriodId,
    kind,
    amountMinor,
    occurredAt,
    incomeId,
    `income_movement:${id}`
  );
}
