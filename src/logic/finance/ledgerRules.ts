// Pure ledger conservation, double-entry transfer, overspend, and rollover rules.

import { fail, ok, type ActionResult } from '../utils/result';
import type {
  DraftSplitInput,
  OverspendCheckResult,
  PlannedEnvelopeMovement,
  PlannedLedgerEntry,
  PlannedTransactionPosting,
  PlannedTransactionSplit,
  TransactionSourceKind,
} from './financeTypes';
import {
  addMinor,
  formatMinorToMoney,
  isValidMinorInt,
  subtractMinor,
  sumMinor,
} from './moneyMath';

export function normalizeCurrencyCode(code: string): ActionResult<string> {
  const trimmed = code.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(trimmed)) {
    return fail('Currency code must be a 3-letter ISO code (e.g., PHP).');
  }
  return ok(trimmed);
}

export function assertSameCurrency(
  expectedCurrency: string,
  actualCurrency: string,
  contextLabel: string
): ActionResult<void> {
  const expected = normalizeCurrencyCode(expectedCurrency);
  if (!expected.ok) return expected;

  const actual = normalizeCurrencyCode(actualCurrency);
  if (!actual.ok) return actual;

  if (expected.data !== actual.data) {
    return fail(
      `${contextLabel} currency (${actual.data}) must match ${expected.data}.`
    );
  }
  return ok();
}

// Derived account balance: opening_balance_minor + SUM(posted ledger signed_amount_minor).
export function computeAccountBalanceMinor(
  openingBalanceMinor: number,
  postedSignedEntriesMinor: readonly number[]
): ActionResult<number> {
  const entriesSum = sumMinor(postedSignedEntriesMinor);
  if (!entriesSum.ok) return entriesSum;
  return addMinor(openingBalanceMinor, entriesSum.data);
}

// Derived envelope balances for one period.
export function computeEnvelopeAvailableMinor(
  openingRolloverMinor: number,
  movementsMinor: readonly number[],
  postedExpenseSplitsMinor: readonly number[]
): ActionResult<{
  allocatedMinor: number;
  spentMinor: number;
  availableMinor: number;
}> {
  const movementSum = sumMinor(movementsMinor);
  if (!movementSum.ok) return movementSum;

  const totalBudgeted = addMinor(openingRolloverMinor, movementSum.data);
  if (!totalBudgeted.ok) return totalBudgeted;

  const spentSum = sumMinor(postedExpenseSplitsMinor);
  if (!spentSum.ok) return spentSum;

  const available = subtractMinor(totalBudgeted.data, spentSum.data);
  if (!available.ok) return available;

  return ok({
    allocatedMinor: movementSum.data,
    spentMinor: spentSum.data,
    availableMinor: available.data,
  });
}

// Available-to-Budget (BR-08): sum(eligible accounts) - sum(positive reserved envelopes).
// Flooring each envelope commitment at 0 prevents overspent envelopes from creating phantom cash.
export function computeAvailableToBudgetMinor(
  eligibleAccountBalancesMinor: readonly number[],
  envelopeAvailableMinorList: readonly number[]
): ActionResult<number> {
  const totalCash = sumMinor(eligibleAccountBalancesMinor);
  if (!totalCash.ok) return totalCash;

  const reservedCommitments = envelopeAvailableMinorList.map((amount) =>
    amount > 0 ? amount : 0
  );
  const totalReserved = sumMinor(reservedCommitments);
  if (!totalReserved.ok) return totalReserved;

  return subtractMinor(totalCash.data, totalReserved.data);
}

// Overspend check (BR-07, FR-FIN-03): requires explicit confirmation if projected remainder < 0.
export function checkEnvelopeOverspend(
  envelopePeriodId: string,
  currentAvailableMinor: number,
  requestedExpenseMinor: number,
  currencyCode: string,
  confirmOverspend: boolean
): ActionResult<OverspendCheckResult> {
  if (!isValidMinorInt(requestedExpenseMinor) || requestedExpenseMinor <= 0) {
    return fail('Expense split amount must be greater than zero.');
  }

  const projected = subtractMinor(currentAvailableMinor, requestedExpenseMinor);
  if (!projected.ok) return projected;

  const isOverspent = projected.data < 0;
  const shortfallMinor = isOverspent ? Math.abs(projected.data) : 0;

  if (isOverspent && !confirmOverspend) {
    const formattedShortfall = formatMinorToMoney(shortfallMinor, currencyCode);
    return fail(
      `This expense exceeds the envelope balance by ${formattedShortfall}. Confirm overspending to continue.`
    );
  }

  return ok({
    envelopePeriodId,
    currentAvailableMinor,
    requestedExpenseMinor,
    projectedAvailableMinor: projected.data,
    shortfallMinor,
    isOverspent,
  });
}

function normalizeTextOrNull(text?: string | null): string | null {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function buildIncomePostingPlan(params: {
  accountId: string;
  currencyCode: string;
  amountMinor: number;
  occurredAt: number;
  splits: readonly DraftSplitInput[];
  idempotencyKey: string;
  memo?: string | null;
  merchant?: string | null;
  sourceKind?: TransactionSourceKind;
  sourceRef?: string | null;
}): ActionResult<PlannedTransactionPosting> {
  const currency = normalizeCurrencyCode(params.currencyCode);
  if (!currency.ok) return currency;

  if (!params.accountId.trim()) {
    return fail('Select a destination account.');
  }

  if (!params.idempotencyKey.trim()) {
    return fail('Transaction idempotency key is required.');
  }

  if (!isValidMinorInt(params.amountMinor) || params.amountMinor <= 0) {
    return fail('Income amount must be greater than zero.');
  }

  if (params.splits.length === 0) {
    return fail('Add at least one income category split.');
  }

  const plannedSplits: PlannedTransactionSplit[] = [];
  for (let i = 0; i < params.splits.length; i += 1) {
    const split = params.splits[i];
    if (!split || !isValidMinorInt(split.amountMinor) || split.amountMinor <= 0) {
      return fail('Each income split must be greater than zero.');
    }
    if (split.envelopePeriodId) {
      return fail('Income splits cannot consume a budget envelope directly.');
    }
    if (split.categoryKind && split.categoryKind !== 'income') {
      return fail('Income splits must use an income category.');
    }
    plannedSplits.push({
      categoryId: split.categoryId,
      envelopePeriodId: null,
      amountMinor: split.amountMinor,
      memo: normalizeTextOrNull(split.memo),
      sortOrder: i,
    });
  }

  const splitSum = sumMinor(plannedSplits.map((s) => s.amountMinor));
  if (!splitSum.ok) return splitSum;

  if (splitSum.data !== params.amountMinor) {
    return fail('Income category splits must add up to the total income amount.');
  }

  return ok({
    accountId: params.accountId,
    counterpartyAccountId: null,
    transactionType: 'income',
    amountMinor: params.amountMinor,
    currencyCode: currency.data,
    occurredAt: params.occurredAt,
    memo: normalizeTextOrNull(params.memo),
    merchant: normalizeTextOrNull(params.merchant),
    sourceKind: params.sourceKind ?? 'manual',
    sourceRef: normalizeTextOrNull(params.sourceRef),
    idempotencyKey: params.idempotencyKey.trim(),
    ledgerEntries: [
      {
        accountId: params.accountId,
        signedAmountMinor: params.amountMinor,
        currencyCode: currency.data,
      },
    ],
    splits: plannedSplits,
  });
}

export function buildExpensePostingPlan(params: {
  accountId: string;
  currencyCode: string;
  amountMinor: number;
  occurredAt: number;
  splits: readonly DraftSplitInput[];
  envelopeAvailableByPeriodId: Readonly<Record<string, number>>;
  confirmOverspend: boolean;
  idempotencyKey: string;
  memo?: string | null;
  merchant?: string | null;
  sourceKind?: TransactionSourceKind;
  sourceRef?: string | null;
}): ActionResult<{
  posting: PlannedTransactionPosting;
  overspendChecks: OverspendCheckResult[];
}> {
  const currency = normalizeCurrencyCode(params.currencyCode);
  if (!currency.ok) return currency;

  if (!params.accountId.trim()) {
    return fail('Select a payment account.');
  }

  if (!params.idempotencyKey.trim()) {
    return fail('Transaction idempotency key is required.');
  }

  if (!isValidMinorInt(params.amountMinor) || params.amountMinor <= 0) {
    return fail('Expense amount must be greater than zero.');
  }

  if (params.splits.length === 0) {
    return fail('Add at least one expense split.');
  }

  const plannedSplits: PlannedTransactionSplit[] = [];
  const requestedByEnvelope: Record<string, number> = {};

  for (let i = 0; i < params.splits.length; i += 1) {
    const split = params.splits[i];
    if (!split || !isValidMinorInt(split.amountMinor) || split.amountMinor <= 0) {
      return fail('Each expense split must be greater than zero.');
    }
    if (split.categoryKind && split.categoryKind !== 'expense') {
      return fail('Expense splits must use an expense category.');
    }

    if (split.envelopePeriodId) {
      const prev = requestedByEnvelope[split.envelopePeriodId] ?? 0;
      const updated = addMinor(prev, split.amountMinor);
      if (!updated.ok) return updated;
      requestedByEnvelope[split.envelopePeriodId] = updated.data;
    }

    plannedSplits.push({
      categoryId: split.categoryId,
      envelopePeriodId: split.envelopePeriodId,
      amountMinor: split.amountMinor,
      memo: normalizeTextOrNull(split.memo),
      sortOrder: i,
    });
  }

  const splitSum = sumMinor(plannedSplits.map((s) => s.amountMinor));
  if (!splitSum.ok) return splitSum;

  if (splitSum.data !== params.amountMinor) {
    return fail('Expense splits must add up to the total expense amount.');
  }

  const overspendChecks: OverspendCheckResult[] = [];
  for (const [envelopePeriodId, requestedMinor] of Object.entries(
    requestedByEnvelope
  )) {
    const currentAvailable = params.envelopeAvailableByPeriodId[envelopePeriodId];
    if (typeof currentAvailable !== 'number') {
      return fail('Selected budget envelope period could not be found.');
    }

    const check = checkEnvelopeOverspend(
      envelopePeriodId,
      currentAvailable,
      requestedMinor,
      currency.data,
      params.confirmOverspend
    );
    if (!check.ok) return check;
    overspendChecks.push(check.data);
  }

  return ok({
    posting: {
      accountId: params.accountId,
      counterpartyAccountId: null,
      transactionType: 'expense',
      amountMinor: params.amountMinor,
      currencyCode: currency.data,
      occurredAt: params.occurredAt,
      memo: normalizeTextOrNull(params.memo),
      merchant: normalizeTextOrNull(params.merchant),
      sourceKind: params.sourceKind ?? 'manual',
      sourceRef: normalizeTextOrNull(params.sourceRef),
      idempotencyKey: params.idempotencyKey.trim(),
      ledgerEntries: [
        {
          accountId: params.accountId,
          signedAmountMinor: -params.amountMinor,
          currencyCode: currency.data,
        },
      ],
      splits: plannedSplits,
    },
    overspendChecks,
  });
}

// Double-entry transfer: -amountMinor on source, +amountMinor on destination, net sum = 0.
export function buildTransferPostingPlan(params: {
  sourceAccountId: string;
  sourceCurrencyCode: string;
  destinationAccountId: string;
  destinationCurrencyCode: string;
  amountMinor: number;
  occurredAt: number;
  idempotencyKey: string;
  memo?: string | null;
}): ActionResult<PlannedTransactionPosting> {
  if (!params.sourceAccountId.trim() || !params.destinationAccountId.trim()) {
    return fail('Select both source and destination accounts.');
  }

  if (params.sourceAccountId === params.destinationAccountId) {
    return fail('Source and destination accounts must be different.');
  }

  const sameCurrency = assertSameCurrency(
    params.sourceCurrencyCode,
    params.destinationCurrencyCode,
    'Destination account'
  );
  if (!sameCurrency.ok) return sameCurrency;

  const currency = normalizeCurrencyCode(params.sourceCurrencyCode);
  if (!currency.ok) return currency;

  if (!params.idempotencyKey.trim()) {
    return fail('Transfer idempotency key is required.');
  }

  if (!isValidMinorInt(params.amountMinor) || params.amountMinor <= 0) {
    return fail('Transfer amount must be greater than zero.');
  }

  const ledgerEntries: PlannedLedgerEntry[] = [
    {
      accountId: params.sourceAccountId,
      signedAmountMinor: -params.amountMinor,
      currencyCode: currency.data,
    },
    {
      accountId: params.destinationAccountId,
      signedAmountMinor: params.amountMinor,
      currencyCode: currency.data,
    },
  ];

  const netSum = sumMinor(ledgerEntries.map((e) => e.signedAmountMinor));
  if (!netSum.ok) return netSum;
  if (netSum.data !== 0) {
    return fail('Transfer double-entry ledger entries must balance to zero.');
  }

  return ok({
    accountId: params.sourceAccountId,
    counterpartyAccountId: params.destinationAccountId,
    transactionType: 'transfer',
    amountMinor: params.amountMinor,
    currencyCode: currency.data,
    occurredAt: params.occurredAt,
    memo: normalizeTextOrNull(params.memo),
    merchant: null,
    sourceKind: 'manual',
    sourceRef: null,
    idempotencyKey: params.idempotencyKey.trim(),
    ledgerEntries,
    splits: [],
  });
}

// Immutable reversal posting (BR-09): negates ledger entries and splits without overwriting history.
export function buildReversalPostingPlan(params: {
  originalTransactionId: string;
  originalPosting: PlannedTransactionPosting;
  occurredAt: number;
  idempotencyKey: string;
  reasonMemo?: string | null;
}): ActionResult<PlannedTransactionPosting> {
  if (!params.originalTransactionId.trim()) {
    return fail('Original transaction ID is required for reversal.');
  }

  if (!params.idempotencyKey.trim()) {
    return fail('Reversal idempotency key is required.');
  }

  if (params.originalPosting.sourceKind === 'reversal') {
    return fail('A reversal transaction cannot be reversed again.');
  }

  const reversedEntries: PlannedLedgerEntry[] =
    params.originalPosting.ledgerEntries.map((entry) => ({
      accountId: entry.accountId,
      signedAmountMinor: -entry.signedAmountMinor,
      currencyCode: entry.currencyCode,
    }));

  const reversedSplits: PlannedTransactionSplit[] =
    params.originalPosting.splits.map((split, index) => ({
      categoryId: split.categoryId,
      envelopePeriodId: split.envelopePeriodId,
      amountMinor: -split.amountMinor,
      memo: split.memo,
      sortOrder: index,
    }));

  return ok({
    accountId: params.originalPosting.accountId,
    counterpartyAccountId: params.originalPosting.counterpartyAccountId,
    transactionType: params.originalPosting.transactionType,
    amountMinor: params.originalPosting.amountMinor,
    currencyCode: params.originalPosting.currencyCode,
    occurredAt: params.occurredAt,
    memo:
      normalizeTextOrNull(params.reasonMemo) ??
      `Reversal of ${params.originalTransactionId}`,
    merchant: params.originalPosting.merchant,
    sourceKind: 'reversal',
    sourceRef: params.originalTransactionId,
    idempotencyKey: params.idempotencyKey.trim(),
    ledgerEntries: reversedEntries,
    splits: reversedSplits,
  });
}

// Envelope-to-envelope reallocation pair (sum = 0, zero physical wallet movement).
export function buildEnvelopeTransferPair(params: {
  sourceEnvelopePeriodId: string;
  destinationEnvelopePeriodId: string;
  amountMinor: number;
  occurredAt: number;
  transferGroupId: string;
  idempotencyKeyBase: string;
  memo?: string | null;
}): ActionResult<[PlannedEnvelopeMovement, PlannedEnvelopeMovement]> {
  if (
    !params.sourceEnvelopePeriodId.trim() ||
    !params.destinationEnvelopePeriodId.trim()
  ) {
    return fail('Select both source and destination envelopes.');
  }

  if (params.sourceEnvelopePeriodId === params.destinationEnvelopePeriodId) {
    return fail('Source and destination envelopes must be different.');
  }

  if (!isValidMinorInt(params.amountMinor) || params.amountMinor <= 0) {
    return fail('Envelope reallocation amount must be greater than zero.');
  }

  const memo = normalizeTextOrNull(params.memo);
  const keyBase = params.idempotencyKeyBase.trim();
  if (!keyBase || !params.transferGroupId.trim()) {
    return fail('Transfer group and idempotency key are required.');
  }

  return ok([
    {
      envelopePeriodId: params.sourceEnvelopePeriodId,
      movementType: 'transfer_out',
      amountMinor: -params.amountMinor,
      occurredAt: params.occurredAt,
      sourceId: null,
      transferGroupId: params.transferGroupId,
      memo,
      idempotencyKey: `${keyBase}:out`,
    },
    {
      envelopePeriodId: params.destinationEnvelopePeriodId,
      movementType: 'transfer_in',
      amountMinor: params.amountMinor,
      occurredAt: params.occurredAt,
      sourceId: null,
      transferGroupId: params.transferGroupId,
      memo,
      idempotencyKey: `${keyBase}:in`,
    },
  ]);
}

// Period rollover (BR-07): positive remainder rolls forward; negative deficit carries forward visibly.
export function computeNextPeriodOpeningRollover(
  closingAvailableMinor: number
): ActionResult<{
  openingRolloverMinor: number;
  positiveRolloverMinor: number;
  carriedDeficitMinor: number;
}> {
  if (!isValidMinorInt(closingAvailableMinor)) {
    return fail('Invalid closing envelope balance.');
  }

  if (closingAvailableMinor >= 0) {
    return ok({
      openingRolloverMinor: closingAvailableMinor,
      positiveRolloverMinor: closingAvailableMinor,
      carriedDeficitMinor: 0,
    });
  }

  return ok({
    openingRolloverMinor: closingAvailableMinor,
    positiveRolloverMinor: 0,
    carriedDeficitMinor: Math.abs(closingAvailableMinor),
  });
}
