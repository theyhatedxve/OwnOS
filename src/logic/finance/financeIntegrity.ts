import type { SQLiteDatabase } from 'expo-sqlite';

import { fail, ok, type ActionResult } from '../utils/result';

// Verifies Phase 2 financial ledger invariants after migration or backup restore.
export async function verifyFinanceIntegrity(
  db: SQLiteDatabase
): Promise<ActionResult<void>> {
  try {
    // 1. Every posted transfer must have 2 ledger entries summing to 0.
    const badTransfer = await db.getFirstAsync<{ id: string }>(`
      SELECT t.id
      FROM financial_transactions t
      LEFT JOIN ledger_entries e ON e.transaction_id = t.id
      WHERE t.transaction_type = 'transfer'
        AND t.status = 'posted'
        AND t.deleted_at IS NULL
      GROUP BY t.id
      HAVING COUNT(e.id) != 2 OR COALESCE(SUM(e.signed_amount_minor), 0) != 0
      LIMIT 1;
    `);
    if (badTransfer) {
      return fail(
        `Financial integrity check failed: unbalanced transfer (${badTransfer.id}).`
      );
    }

    // 2. Every posted income/expense must conserve splits against header amount.
    const badSplitSum = await db.getFirstAsync<{ id: string }>(`
      SELECT t.id
      FROM financial_transactions t
      LEFT JOIN transaction_splits s ON s.transaction_id = t.id
      WHERE t.transaction_type IN ('income', 'expense')
        AND t.status = 'posted'
        AND t.deleted_at IS NULL
      GROUP BY t.id, t.amount_minor, t.source_kind
      HAVING COALESCE(SUM(s.amount_minor), 0) != CASE
        WHEN t.source_kind = 'reversal' THEN -t.amount_minor
        ELSE t.amount_minor
      END
      LIMIT 1;
    `);
    if (badSplitSum) {
      return fail(
        `Financial integrity check failed: split sum mismatch (${badSplitSum.id}).`
      );
    }

    // 3. Every envelope reallocation transfer group must sum to 0.
    const badEnvelopeTransfer = await db.getFirstAsync<{ groupId: string }>(`
      SELECT transfer_group_id AS groupId
      FROM envelope_movements
      WHERE transfer_group_id IS NOT NULL
        AND movement_type IN ('transfer_in', 'transfer_out')
      GROUP BY transfer_group_id
      HAVING COALESCE(SUM(amount_minor), 0) != 0
      LIMIT 1;
    `);
    if (badEnvelopeTransfer) {
      return fail(
        `Financial integrity check failed: unbalanced envelope transfer (${badEnvelopeTransfer.groupId}).`
      );
    }

    // 4. Ledger entry currencies must match parent transaction and account currencies.
    const badCurrency = await db.getFirstAsync<{ id: string }>(`
      SELECT e.id
      FROM ledger_entries e
      JOIN financial_transactions t ON t.id = e.transaction_id
      JOIN financial_accounts a ON a.id = e.account_id
      WHERE e.currency_code != t.currency_code
         OR e.currency_code != a.currency_code
      LIMIT 1;
    `);
    if (badCurrency) {
      return fail(
        `Financial integrity check failed: currency mismatch on ledger entry (${badCurrency.id}).`
      );
    }

    return ok();
  } catch {
    return fail('Could not verify financial ledger integrity.');
  }
}
