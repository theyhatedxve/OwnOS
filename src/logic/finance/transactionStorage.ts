import type { SQLiteDatabase } from 'expo-sqlite';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import type {
  PlannedLedgerEntry,
  PlannedTransactionPosting,
  PlannedTransactionSplit,
} from './financeTypes';
import { computeEnvelopeAvailableMinor } from './ledgerRules';

export type OverspendWarning = {
  postingId: string;
  budgetPeriodId: string;
  envelopeId: string;
  envelopeName: string;
  currencyCode: string;
  currentAvailableMinor: number;
  requestedMinor: number;
  projectedAvailableMinor: number;
  shortfallMinor: number;
};

export function matchesOverspendWarning(reviewed: OverspendWarning | undefined, current: OverspendWarning) {
  return reviewed?.postingId === current.postingId &&
    reviewed.budgetPeriodId === current.budgetPeriodId &&
    reviewed.envelopeId === current.envelopeId &&
    reviewed.currencyCode === current.currencyCode &&
    reviewed.currentAvailableMinor === current.currentAvailableMinor &&
    reviewed.requestedMinor === current.requestedMinor;
}

export type PostTransactionOutcome =
  | { status: 'posted'; transactionId: string }
  | { status: 'overspend_confirmation_required'; warning: OverspendWarning };

export type TransactionInput = {
  accountId: string;
  amountMinor: number;
  occurredAt: number;
  requestId: string;
  memo?: string;
} & (
  | { kind: 'income'; categoryId: string }
  | {
      kind: 'expense';
      categoryId: string;
      envelopeId?: string;
      reviewedWarning?: OverspendWarning;
    }
  | { kind: 'transfer'; destinationAccountId: string }
);

type TransactionHeader = Omit<PlannedTransactionPosting, 'ledgerEntries' | 'splits'> & {
  id: string;
};

export function toLocalIsoDate(timestampMs: number): string {
  const date = new Date(timestampMs);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function findHeader(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<TransactionHeader>(
    `SELECT id, account_id AS accountId,
            counterparty_account_id AS counterpartyAccountId,
            transaction_type AS transactionType, amount_minor AS amountMinor,
            currency_code AS currencyCode, occurred_at AS occurredAt, memo, merchant,
            source_kind AS sourceKind, source_ref AS sourceRef,
            idempotency_key AS idempotencyKey
     FROM financial_transactions
     WHERE id = ? AND status = 'posted' AND deleted_at IS NULL;`,
    id
  );
}

export function readSplits(db: SQLiteDatabase, id: string) {
  return db.getAllAsync<PlannedTransactionSplit>(
    `SELECT category_id AS categoryId, envelope_period_id AS envelopePeriodId,
            amount_minor AS amountMinor, memo, sort_order AS sortOrder
     FROM transaction_splits WHERE transaction_id = ? ORDER BY sort_order, id;`,
    id
  );
}

export function readLedgerEntries(db: SQLiteDatabase, id: string) {
  return db.getAllAsync<PlannedLedgerEntry>(
    `SELECT account_id AS accountId, signed_amount_minor AS signedAmountMinor,
            currency_code AS currencyCode
     FROM ledger_entries WHERE transaction_id = ?;`,
    id
  );
}

export function findWallet(db: SQLiteDatabase, id: string) {
  return db.getFirstAsync<{ currencyCode: string }>(
    `SELECT currency_code AS currencyCode FROM financial_accounts
     WHERE id = ? AND deleted_at IS NULL AND is_archived = 0;`,
    id
  );
}

export async function readEnvelopeAvailableForPeriod(
  db: SQLiteDatabase,
  envelopePeriodId: string
): Promise<ActionResult<number>> {
  const row = await db.getFirstAsync<{
    openingMinor: number;
    allocatedMinor: number;
    spentMinor: number;
  }>(
    `SELECT
       ep.opening_rollover_minor AS openingMinor,
       COALESCE((
         SELECT SUM(m.amount_minor)
         FROM envelope_movements m
         WHERE m.envelope_period_id = ep.id
       ), 0) AS allocatedMinor,
       COALESCE((
         SELECT SUM(s.amount_minor)
         FROM transaction_splits s
         JOIN financial_transactions t ON t.id = s.transaction_id
         WHERE s.envelope_period_id = ep.id
           AND t.transaction_type = 'expense'
           AND t.status = 'posted'
           AND t.deleted_at IS NULL
       ), 0) AS spentMinor
     FROM envelope_periods ep
     WHERE ep.id = ? AND ep.deleted_at IS NULL;`,
    envelopePeriodId
  );

  if (!row) return fail('Selected budget envelope period could not be found.');

  const balance = computeEnvelopeAvailableMinor(
    row.openingMinor,
    [row.allocatedMinor],
    [row.spentMinor]
  );
  return balance.ok ? ok(balance.data.availableMinor) : balance;
}

export async function savePosting(db: SQLiteDatabase, posting: PlannedTransactionPosting) {
  const id = createRecordId();
  const now = Date.now();

  await db.runAsync(
    `INSERT INTO financial_transactions (
       id, created_at, updated_at, account_id, counterparty_account_id,
       transaction_type, amount_minor, currency_code, occurred_at, memo,
       merchant, source_kind, source_ref, idempotency_key
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    id, now, now, posting.accountId, posting.counterpartyAccountId,
    posting.transactionType, posting.amountMinor, posting.currencyCode,
    posting.occurredAt, posting.memo, posting.merchant, posting.sourceKind,
    posting.sourceRef, posting.idempotencyKey
  );

  for (const entry of posting.ledgerEntries) {
    await db.runAsync(
      `INSERT INTO ledger_entries (
         id, transaction_id, account_id, signed_amount_minor, currency_code, created_at
       ) VALUES (?, ?, ?, ?, ?, ?);`,
      createRecordId(), id, entry.accountId, entry.signedAmountMinor, entry.currencyCode, now
    );
  }

  for (const split of posting.splits) {
    await db.runAsync(
      `INSERT INTO transaction_splits (
         id, transaction_id, category_id, envelope_period_id, amount_minor, memo, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      createRecordId(), id, split.categoryId, split.envelopePeriodId,
      split.amountMinor, split.memo, split.sortOrder
    );
  }
  return id;
}

export async function checkRetry(
  db: SQLiteDatabase,
  id: string,
  input: TransactionInput
): Promise<ActionResult<PostTransactionOutcome>> {
  const previous = await findHeader(db, id);
  const destination = input.kind === 'transfer' ? input.destinationAccountId : null;
  if (!previous || previous.sourceKind !== 'manual' ||
      previous.accountId !== input.accountId || previous.counterpartyAccountId !== destination ||
      previous.transactionType !== input.kind || previous.amountMinor !== input.amountMinor ||
      previous.occurredAt !== input.occurredAt || previous.memo !== (input.memo?.trim() || null)) {
    return fail('This transaction request was already used with different details.');
  }

  if (input.kind !== 'transfer') {
    const splits = await readSplits(db, id);
    if (splits.length !== 1 || splits[0]?.categoryId !== input.categoryId) {
      return fail('This transaction request was already used with different details.');
    }

    if (input.kind === 'expense') {
      const expectedEnvelopeId = input.envelopeId?.trim() || null;
      const savedPeriodId = splits[0]?.envelopePeriodId ?? null;
      const savedEnvelope = savedPeriodId
        ? await db.getFirstAsync<{ envelopeId: string }>(
            'SELECT envelope_id AS envelopeId FROM envelope_periods WHERE id = ?;',
            savedPeriodId
          )
        : null;

      if ((savedEnvelope?.envelopeId ?? null) !== expectedEnvelopeId) {
        return fail('This transaction request was already used with different details.');
      }
    }
  }
  return ok({ status: 'posted', transactionId: id });
}
