import { getActiveDatabase } from '../database/connection';
import { fail, ok, type ActionResult } from '../utils/result';
import type { FinanceActivity } from './financeActivity';

export type ReportKindFilter = 'all' | 'income' | 'expense' | 'transfer';

export type FinanceReportFilter = {
  month: string;
  kind: ReportKindFilter;
  search: string;
};

export type CategoryReportRow = {
  categoryName: string;
  kind: 'income' | 'expense';
  currencyCode: string;
  totalMinor: number;
  count: number;
};

export type FinanceReportResult = {
  categories: CategoryReportRow[];
  transactions: FinanceActivity[];
};

function parseMonthRange(monthText: string): ActionResult<{ startMs: number; endMs: number } | null> {
  const value = monthText.trim();
  if (!value) return ok(null);

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return fail('Enter a month in YYYY-MM format or leave blank for all dates.');
  }

  const year = Number(value.slice(0, 4));
  const monthNumber = Number(value.slice(5, 7));
  const startMs = new Date(year, monthNumber - 1, 1, 0, 0, 0, 0).getTime();
  const endMs = new Date(year, monthNumber, 0, 23, 59, 59, 999).getTime();
  return ok({ startMs, endMs });
}

export async function loadFinanceReport(
  filter: FinanceReportFilter
): Promise<ActionResult<FinanceReportResult>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  const range = parseMonthRange(filter.month);
  if (!range.ok) return range;

  const searchTerm = filter.search.trim();
  const searchLike = searchTerm ? `%${searchTerm.toLowerCase()}%` : null;

  try {
    const startMs = range.data?.startMs ?? null;
    const endMs = range.data?.endMs ?? null;
    const kindParam = filter.kind === 'all' ? null : filter.kind;

    const [transactions, categories] = await Promise.all([
      db.getAllAsync<FinanceActivity>(
        `SELECT t.id, t.transaction_type AS kind, t.amount_minor AS amountMinor,
                t.currency_code AS currencyCode, a.name AS wallet,
                destination.name AS destinationWallet, t.occurred_at AS occurredAt,
                (SELECT c.name FROM transaction_splits s
                 JOIN financial_categories c ON c.id = s.category_id
                 WHERE s.transaction_id = t.id ORDER BY s.sort_order, s.id LIMIT 1) AS category,
                (SELECT e.name FROM transaction_splits s
                 JOIN envelope_periods ep ON ep.id = s.envelope_period_id
                 JOIN budget_envelopes e ON e.id = ep.envelope_id
                 WHERE s.transaction_id = t.id ORDER BY s.sort_order, s.id LIMIT 1) AS envelope,
                t.memo, t.source_kind AS sourceKind,
                EXISTS (SELECT 1 FROM financial_transactions r
                        WHERE r.source_kind = 'reversal' AND r.source_ref = t.id
                          AND r.status = 'posted' AND r.deleted_at IS NULL) AS reversed
         FROM financial_transactions t
         JOIN financial_accounts a ON a.id = t.account_id
         LEFT JOIN financial_accounts destination ON destination.id = t.counterparty_account_id
         WHERE t.status = 'posted'
           AND t.deleted_at IS NULL
           AND (? IS NULL OR t.occurred_at >= ?)
           AND (? IS NULL OR t.occurred_at <= ?)
           AND (? IS NULL OR t.transaction_type = ?)
           AND (
             ? IS NULL
             OR LOWER(COALESCE(t.memo, '')) LIKE ?
             OR LOWER(a.name) LIKE ?
             OR LOWER(COALESCE(destination.name, '')) LIKE ?
             OR EXISTS (
               SELECT 1 FROM transaction_splits s
               LEFT JOIN financial_categories c ON c.id = s.category_id
               LEFT JOIN envelope_periods ep ON ep.id = s.envelope_period_id
               LEFT JOIN budget_envelopes e ON e.id = ep.envelope_id
               WHERE s.transaction_id = t.id
                 AND (LOWER(COALESCE(c.name, '')) LIKE ? OR LOWER(COALESCE(e.name, '')) LIKE ?)
             )
           )
         ORDER BY t.occurred_at DESC, t.created_at DESC, t.id DESC
         LIMIT 100;`,
        startMs,
        startMs,
        endMs,
        endMs,
        kindParam,
        kindParam,
        searchLike,
        searchLike,
        searchLike,
        searchLike,
        searchLike,
        searchLike
      ),
      db.getAllAsync<CategoryReportRow>(
        `SELECT COALESCE(c.name, 'Uncategorized') AS categoryName,
                t.transaction_type AS kind,
                t.currency_code AS currencyCode,
                COALESCE(SUM(s.amount_minor), 0) AS totalMinor,
                COUNT(DISTINCT t.id) AS count
         FROM transaction_splits s
         JOIN financial_transactions t ON t.id = s.transaction_id
         JOIN financial_accounts a ON a.id = t.account_id
         LEFT JOIN financial_categories c ON c.id = s.category_id
         LEFT JOIN envelope_periods ep ON ep.id = s.envelope_period_id
         LEFT JOIN budget_envelopes e ON e.id = ep.envelope_id
         WHERE t.status = 'posted'
           AND t.deleted_at IS NULL
           AND t.transaction_type IN ('income', 'expense')
           AND (? IS NULL OR t.occurred_at >= ?)
           AND (? IS NULL OR t.occurred_at <= ?)
           AND (? IS NULL OR t.transaction_type = ?)
           AND (
             ? IS NULL
             OR LOWER(COALESCE(t.memo, '')) LIKE ?
             OR LOWER(a.name) LIKE ?
             OR LOWER(COALESCE(c.name, '')) LIKE ?
             OR LOWER(COALESCE(e.name, '')) LIKE ?
           )
         GROUP BY COALESCE(c.name, 'Uncategorized'), t.transaction_type, t.currency_code
         HAVING totalMinor != 0
         ORDER BY t.currency_code ASC, t.transaction_type ASC, ABS(totalMinor) DESC;`,
        startMs,
        startMs,
        endMs,
        endMs,
        kindParam,
        kindParam,
        searchLike,
        searchLike,
        searchLike,
        searchLike,
        searchLike
      ),
    ]);

    return ok({ categories, transactions });
  } catch {
    return fail('Could not load finance report.');
  }
}
