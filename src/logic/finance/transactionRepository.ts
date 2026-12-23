import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import type { CategoryKind, PlannedTransactionPosting } from './financeTypes';
import {
  buildExpensePostingPlan,
  buildIncomePostingPlan,
  buildReversalPostingPlan,
  buildTransferPostingPlan,
  checkEnvelopeOverspend,
} from './ledgerRules';
import {
  type OverspendWarning,
  matchesOverspendWarning,
  type PostTransactionOutcome,
  type TransactionInput,
  toLocalIsoDate,
  findHeader,
  readSplits,
  readLedgerEntries,
  findWallet,
  readEnvelopeAvailableForPeriod,
  savePosting,
  checkRetry,
} from './transactionStorage';

export {
  type OverspendWarning,
  matchesOverspendWarning,
  type PostTransactionOutcome,
} from './transactionStorage';

export async function postTransaction(
  input: TransactionInput
): Promise<ActionResult<PostTransactionOutcome>> {
  const requestId = input.requestId.trim();
  if (!requestId || requestId.length > 120) return fail('Invalid transaction request ID.');
  if (!Number.isSafeInteger(input.occurredAt) || input.occurredAt < 0) {
    return fail('Enter a valid transaction date.');
  }

  return runSessionWrite(async (db) => {
    const idempotencyKey = 'manual:' + requestId;
    const previous = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM financial_transactions WHERE idempotency_key = ?;',
      idempotencyKey
    );
    if (previous) return checkRetry(db, previous.id, input);

    const wallet = await findWallet(db, input.accountId);
    if (!wallet) return fail('Choose an active wallet.');

    const common = {
      amountMinor: input.amountMinor,
      occurredAt: input.occurredAt,
      idempotencyKey,
      memo: input.memo,
    };

    if (input.kind === 'transfer') {
      const destination = await findWallet(db, input.destinationAccountId);
      if (!destination) return fail('Choose an active destination wallet.');

      const plan = buildTransferPostingPlan({
        ...common,
        sourceAccountId: input.accountId,
        sourceCurrencyCode: wallet.currencyCode,
        destinationAccountId: input.destinationAccountId,
        destinationCurrencyCode: destination.currencyCode,
      });
      if (!plan.ok) return plan;
      const transactionId = await savePosting(db, plan.data);
      return ok({ status: 'posted', transactionId });
    }

    const category = await db.getFirstAsync<{ kind: CategoryKind }>(
      'SELECT kind FROM financial_categories WHERE id = ? AND deleted_at IS NULL;',
      input.categoryId
    );
    if (category?.kind !== input.kind) {
      return fail('Choose a category that matches the transaction.');
    }

    if (input.kind === 'income') {
      const plan = buildIncomePostingPlan({
        ...common,
        accountId: input.accountId,
        currencyCode: wallet.currencyCode,
        splits: [{
          categoryId: input.categoryId,
          categoryKind: category.kind,
          envelopePeriodId: null,
          amountMinor: input.amountMinor,
        }],
      });
      if (!plan.ok) return plan;
      const transactionId = await savePosting(db, plan.data);
      return ok({ status: 'posted', transactionId });
    }

    const envelopeId = input.envelopeId?.trim() || null;
    let envelopePeriodId: string | null = null;
    const envelopeAvailableByPeriodId: Record<string, number> = {};

    if (envelopeId) {
      const envelope = await db.getFirstAsync<{
        id: string;
        name: string;
        currencyCode: string;
      }>(
        `SELECT id, name, currency_code AS currencyCode
         FROM budget_envelopes
         WHERE id = ? AND is_archived = 0 AND deleted_at IS NULL;`,
        envelopeId
      );
      if (!envelope) return fail('Choose an active budget envelope.');
      if (envelope.currencyCode !== wallet.currencyCode) {
        return fail(
          `Envelope currency (${envelope.currencyCode}) must match ${wallet.currencyCode}.`
        );
      }

      const occurredDate = toLocalIsoDate(input.occurredAt);
      const period = await db.getFirstAsync<{ id: string }>(
        `SELECT id
         FROM budget_periods
         WHERE currency_code = ?
           AND status = 'open'
           AND deleted_at IS NULL
           AND start_date <= ?
           AND end_date >= ?
         LIMIT 1;`,
        wallet.currencyCode,
        occurredDate,
        occurredDate
      );
      if (!period) {
        return fail('Create an open budget period for this date and currency first.');
      }

      const existingPeriod = await db.getFirstAsync<{ id: string }>(
        `SELECT id
         FROM envelope_periods
         WHERE envelope_id = ? AND budget_period_id = ? AND deleted_at IS NULL;`,
        envelope.id,
        period.id
      );

      let currentAvailableMinor = 0;
      if (existingPeriod) {
        const balance = await readEnvelopeAvailableForPeriod(db, existingPeriod.id);
        if (!balance.ok) return balance;
        currentAvailableMinor = balance.data;
      }

      const previewCheck = checkEnvelopeOverspend(
        existingPeriod?.id ?? 'pending',
        currentAvailableMinor,
        input.amountMinor,
        wallet.currencyCode,
        true
      );
      if (!previewCheck.ok) return previewCheck;

      if (previewCheck.data.isOverspent) {
        const warning: OverspendWarning = {
          postingId: idempotencyKey,
          budgetPeriodId: period.id,
          envelopeId: envelope.id,
          envelopeName: envelope.name,
          currencyCode: wallet.currencyCode,
          currentAvailableMinor,
          requestedMinor: input.amountMinor,
          projectedAvailableMinor: previewCheck.data.projectedAvailableMinor,
          shortfallMinor: previewCheck.data.shortfallMinor,
        };
        if (!matchesOverspendWarning(input.reviewedWarning, warning)) {
          return ok({ status: 'overspend_confirmation_required', warning });
        }
      }

      if (existingPeriod) {
        envelopePeriodId = existingPeriod.id;
      } else {
        const now = Date.now();
        envelopePeriodId = createRecordId();
        await db.runAsync(
          `INSERT INTO envelope_periods (
             id, created_at, updated_at, envelope_id, budget_period_id
           ) VALUES (?, ?, ?, ?, ?);`,
          envelopePeriodId,
          now,
          now,
          envelope.id,
          period.id
        );
      }

      envelopeAvailableByPeriodId[envelopePeriodId] = currentAvailableMinor;
    }

    const plan = buildExpensePostingPlan({
      ...common,
      accountId: input.accountId,
      currencyCode: wallet.currencyCode,
      splits: [{
        categoryId: input.categoryId,
        categoryKind: category.kind,
        envelopePeriodId,
        amountMinor: input.amountMinor,
      }],
      envelopeAvailableByPeriodId,
      confirmOverspend: Boolean(input.reviewedWarning),
    });
    if (!plan.ok) return plan;

    const transactionId = await savePosting(db, plan.data.posting);
    return ok({ status: 'posted', transactionId });
  });
}

export async function reverseTransaction(id: string): Promise<ActionResult<string>> {
  return runSessionWrite(async (db) => {
    const original = await findHeader(db, id);
    if (!original || original.sourceKind === 'reversal') {
      return fail('Choose an original posted transaction to reverse.');
    }

    const previous = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM financial_transactions
       WHERE source_kind = 'reversal' AND source_ref = ?
         AND status = 'posted' AND deleted_at IS NULL;`,
      id
    );
    if (previous) return ok(previous.id);

    const ledgerEntries = await readLedgerEntries(db, id);
    if (ledgerEntries.length === 0) return fail('The original ledger entries are missing.');

    const plan = buildReversalPostingPlan({
      originalTransactionId: id,
      originalPosting: { ...original, ledgerEntries, splits: await readSplits(db, id) },
      occurredAt: Date.now(),
      idempotencyKey: 'reversal:' + id,
    });
    return plan.ok ? ok(await savePosting(db, plan.data)) : plan;
  });
}

export async function getTransaction(
  id: string
): Promise<ActionResult<PlannedTransactionPosting>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const header = await findHeader(db, id);
    if (!header) return fail('Transaction not found.');
    const ledgerEntries = await readLedgerEntries(db, id);
    const splits = await readSplits(db, id);
    return ok({ ...header, ledgerEntries, splits });
  } catch {
    return fail('Could not load the transaction.');
  }
}
