import { getActiveDatabase } from '../database/connection';
import { fail, ok, type ActionResult } from '../utils/result';
import type { TransactionSourceKind, TransactionType } from './financeTypes';

export type FinanceActivity = {
  id: string;
  kind: TransactionType;
  amountMinor: number;
  currencyCode: string;
  wallet: string;
  destinationWallet: string | null;
  category: string | null;
  envelope: string | null;
  occurredAt: number;
  memo: string | null;
  sourceKind: TransactionSourceKind;
  reversed: number;
};

export async function listFinanceActivity(limit: number): Promise<ActionResult<FinanceActivity[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');
  try {
    return ok(await db.getAllAsync<FinanceActivity>(`
      SELECT t.id, t.transaction_type AS kind, t.amount_minor AS amountMinor,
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
      WHERE t.status = 'posted' AND t.deleted_at IS NULL
      ORDER BY t.occurred_at DESC, t.created_at DESC, t.id DESC
      LIMIT ?;
    `, limit));
  } catch {
    return fail('Could not load transaction activity.');
  }
}
