// Core TypeScript types for Phase 2 Finance & Envelope Budgeting.

export type AccountType = 'cash' | 'bank' | 'ewallet' | 'other';

export type CategoryKind = 'income' | 'expense';

export type TransactionType = 'income' | 'expense' | 'transfer' | 'adjustment';

export type TransactionSourceKind =
  | 'manual'
  | 'recurring_approval'
  | 'reversal'
  | 'opening_adjustment';

export type EnvelopeMovementType =
  | 'allocate'
  | 'release'
  | 'transfer_in'
  | 'transfer_out'
  | 'adjustment';

export type SavingsGoalStatus = 'active' | 'completed' | 'archived';

export type DraftSplitInput = {
  categoryId: string | null;
  categoryKind?: CategoryKind | null;
  envelopePeriodId: string | null;
  amountMinor: number;
  memo?: string | null;
};

export type PlannedLedgerEntry = {
  accountId: string;
  signedAmountMinor: number;
  currencyCode: string;
};

export type PlannedTransactionSplit = {
  categoryId: string | null;
  envelopePeriodId: string | null;
  amountMinor: number;
  memo: string | null;
  sortOrder: number;
};

export type PlannedTransactionPosting = {
  accountId: string;
  counterpartyAccountId: string | null;
  transactionType: TransactionType;
  amountMinor: number;
  currencyCode: string;
  occurredAt: number;
  memo: string | null;
  merchant: string | null;
  sourceKind: TransactionSourceKind;
  sourceRef: string | null;
  idempotencyKey: string;
  ledgerEntries: PlannedLedgerEntry[];
  splits: PlannedTransactionSplit[];
};

export type OverspendCheckResult = {
  envelopePeriodId: string;
  currentAvailableMinor: number;
  requestedExpenseMinor: number;
  projectedAvailableMinor: number;
  shortfallMinor: number;
  isOverspent: boolean;
};

export type PlannedEnvelopeMovement = {
  envelopePeriodId: string;
  movementType: EnvelopeMovementType;
  amountMinor: number;
  occurredAt: number;
  sourceId: string | null;
  transferGroupId: string | null;
  memo: string | null;
  idempotencyKey: string;
};
