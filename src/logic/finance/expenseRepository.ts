import { runSessionWrite } from '../auth/authService';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import {
  ensureDefaultAccount,
  ensureCategory,
  ensureOpenPeriod,
  ensureEnvelopePeriod,
  ensureExtraMoneyEnvelope,
} from './cashflowSetup';
import { readIncomeMovementTotals, appendIncomeMovement } from './incomeMovements';

export type SaveExpenseInput = {
  id?: string;
  source: string;
  amountMinor: number;
  currencyCode: string;
  categoryName: string;
  occurredAt: number;
  notes: string;
  accountId?: string | null;
  envelopeId?: string | null;
};

export async function saveExpenseRecord(
  input: SaveExpenseInput
): Promise<ActionResult<string>> {
  if (!Number.isFinite(input.amountMinor) || input.amountMinor <= 0) {
    return fail('Enter an amount greater than 0.');
  }

  return runSessionWrite(async (db) => {
    const accountId =
      input.accountId || (await ensureDefaultAccount(db, input.currencyCode));
    const categoryId = await ensureCategory(db, input.categoryName, 'expense');
    const periodId = await ensureOpenPeriod(db, input.currencyCode);
    // Automatically deduct from Extra Money envelope unless user explicitly chose another envelope
    const targetEnvelopeId =
      input.envelopeId ||
      (await ensureExtraMoneyEnvelope(db, input.currencyCode));
    const envelopePeriodId = await ensureEnvelopePeriod(
      db,
      targetEnvelopeId,
      periodId
    );
    const now = Date.now();

    if (input.id) {
      const exists = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM financial_transactions WHERE id = ? AND deleted_at IS NULL;',
        input.id
      );
      if (!exists) return fail('Expense record not found.');

      await db.runAsync(
        `UPDATE financial_transactions
         SET updated_at = ?, account_id = ?, amount_minor = ?, currency_code = ?, occurred_at = ?,
             merchant = ?, memo = ?
         WHERE id = ?;`,
        now,
        accountId,
        input.amountMinor,
        input.currencyCode,
        input.occurredAt,
        input.source.trim() || input.categoryName,
        input.notes.trim() || null,
        input.id
      );
      await db.runAsync(
        `UPDATE ledger_entries SET account_id = ?, signed_amount_minor = ?, currency_code = ?
         WHERE transaction_id = ?;`,
        accountId,
        -input.amountMinor,
        input.currencyCode,
        input.id
      );
      await db.runAsync(
        `UPDATE transaction_splits SET category_id = ?, envelope_period_id = ?, amount_minor = ?
         WHERE transaction_id = ?;`,
        categoryId,
        envelopePeriodId,
        input.amountMinor,
        input.id
      );
      return ok(input.id);
    }

    const txId = createRecordId();
    await db.runAsync(
      `INSERT INTO financial_transactions (
         id, created_at, updated_at, account_id, counterparty_account_id,
         transaction_type, status, amount_minor, currency_code, occurred_at,
         memo, merchant, source_kind, idempotency_key
       ) VALUES (?, ?, ?, ?, NULL, 'expense', 'posted', ?, ?, ?, ?, ?, 'manual', ?);`,
      txId,
      now,
      now,
      accountId,
      input.amountMinor,
      input.currencyCode,
      input.occurredAt,
      input.notes.trim() || null,
      input.source.trim() || input.categoryName,
      `exp_${txId}`
    );

    await db.runAsync(
      `INSERT INTO ledger_entries (
         id, transaction_id, account_id, signed_amount_minor, currency_code, created_at
       ) VALUES (?, ?, ?, ?, ?, ?);`,
      createRecordId(),
      txId,
      accountId,
      -input.amountMinor,
      input.currencyCode,
      now
    );

    await db.runAsync(
      `INSERT INTO transaction_splits (
         id, transaction_id, category_id, envelope_period_id, amount_minor, memo, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, 0);`,
      createRecordId(),
      txId,
      categoryId,
      envelopePeriodId,
      input.amountMinor,
      input.notes.trim() || null
    );

    return ok(txId);
  });
}

export async function deleteCashflowRecord(
  id: string
): Promise<ActionResult<void>> {
  return runSessionWrite(async (db) => {
    const existing = await db.getFirstAsync<{ transactionType: string }>(
      `SELECT transaction_type AS transactionType
       FROM financial_transactions
       WHERE id = ? AND deleted_at IS NULL;`,
      id
    );
    if (!existing) return fail('Record not found.');

    const now = Date.now();
    if (existing.transactionType === 'income') {
      const allocations = await readIncomeMovementTotals(db, id);
      if (allocations.some((row) => row.isClosed === 1)) {
        return fail('This income affects a closed budget month.');
      }

      for (const allocation of allocations) {
        await appendIncomeMovement(
          db, id, allocation.envelopePeriodId,
          allocation.amountMinor > 0 ? 'release' : 'adjustment',
          -allocation.amountMinor, now
        );
      }
    }

    await db.runAsync(
      `UPDATE financial_transactions
       SET deleted_at = ?, status = 'voided', updated_at = ? WHERE id = ?;`,
      now, now, id
    );
    return ok();
  });
}
