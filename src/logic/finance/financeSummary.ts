import { getActiveDatabase } from '../database/connection';
import { fail, ok, type ActionResult } from '../utils/result';
import { listAccountBalances } from './financeCatalog';
import {
  summarizeFinanceByCurrency,
  type CurrencyFinanceSummary,
  type CurrencyFlowTotals,
} from './spendingCalculator';

export type FinanceDashboardSummary = {
  monthLabel: string;
  currencies: CurrencyFinanceSummary[];
  pendingBillsCount: number;
};

function currentMonthBounds(nowMs = Date.now()) {
  const now = new Date(nowMs);
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const startMs = new Date(year, monthIndex, 1, 0, 0, 0, 0).getTime();
  const endMs = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999).getTime();
  const monthLabel = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  return { startMs, endMs, monthLabel };
}

export async function loadFinanceSummary(
  nowMs = Date.now()
): Promise<ActionResult<FinanceDashboardSummary>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const { startMs, endMs, monthLabel } = currentMonthBounds(nowMs);
    const walletsResult = await listAccountBalances(false);
    if (!walletsResult.ok) return walletsResult;

    const [flows, pendingRow] = await Promise.all([
      db.getAllAsync<CurrencyFlowTotals>(
        `SELECT
           t.currency_code AS currencyCode,
           COALESCE(SUM(CASE
             WHEN t.transaction_type = 'income' THEN e.signed_amount_minor
             ELSE 0
           END), 0) AS monthIncomeMinor,
           COALESCE(SUM(CASE
             WHEN t.transaction_type = 'expense' THEN -e.signed_amount_minor
             ELSE 0
           END), 0) AS monthExpenseMinor
         FROM financial_transactions t
         JOIN ledger_entries e ON e.transaction_id = t.id
         WHERE t.status = 'posted'
           AND t.deleted_at IS NULL
           AND t.transaction_type IN ('income', 'expense')
           AND t.occurred_at >= ?
           AND t.occurred_at <= ?
         GROUP BY t.currency_code;`,
        startMs,
        endMs
      ),
      db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) AS count
         FROM recurring_occurrences o
         JOIN recurring_rules r ON r.id = o.recurring_rule_id
         WHERE o.status = 'pending'
           AND o.deleted_at IS NULL
           AND r.deleted_at IS NULL;`
      ),
    ]);

    const summarized = summarizeFinanceByCurrency(walletsResult.data, flows);
    if (!summarized.ok) return summarized;

    return ok({
      monthLabel,
      currencies: summarized.data,
      pendingBillsCount: Number(pendingRow?.count) || 0,
    });
  } catch {
    return fail('Could not load finance summary.');
  }
}
