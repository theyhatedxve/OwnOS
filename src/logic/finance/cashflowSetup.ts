import type { SQLiteDatabase } from 'expo-sqlite';

import { createRecordId } from '../utils/id';
import { type IncomeAllocation } from './incomeMovements';

export const EXTRA_MONEY_ENVELOPE_NAME = 'Extra Money';

export const INCOME_CATEGORIES = [
  'Salary',
  'Bonus',
  'Freelance',
  'Commission',
  'Business',
  'Side Hustle',
  'Allowance',
  'Gift',
  'Refund',
  'Cashback',
  'Interest',
  'Other',
] as const;

export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Bills',
  'Shopping',
  'Fun',
  'Health',
  'Phone',
  'Fees',
  'Other',
] as const;

export const ENVELOPE_PALETTE = [
  '#D13E1E', // OwnOS Signal Vermilion
  '#2563EB', // Cobalt Blue
  '#0891B2', // Teal
  '#16A34A', // Emerald
  '#D97706', // Amber
  '#DB2777', // Rose
] as const;

export type CashflowKind = 'income' | 'expense';

export type CashflowRecord = {
  id: string;
  kind: CashflowKind;
  source: string;
  amountMinor: number;
  currencyCode: string;
  categoryName: string;
  occurredAt: number;
  notes: string;
  envelopeName: string | null;
  incomeAllocations: IncomeAllocation[];
};

export type LiteralEnvelopeCard = {
  id: string;
  name: string;
  currencyCode: string;
  colorToken: string;
  isExtraMoney: boolean;
  allocatedMinor: number;
  spentMinor: number;
  balanceMinor: number;
};

export type EnvelopeOverviewSnapshot = {
  currencyCode: string;
  totalBalanceMinor: number;
  envelopes: LiteralEnvelopeCard[];
};

export function currentMonthBounds(now = new Date()): {
  label: string;
  startDate: string;
  endDate: string;
} {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const mm = String(m).padStart(2, '0');
  const lastDay = new Date(y, m, 0).getDate();
  return {
    label: `${y}-${mm}`,
    startDate: `${y}-${mm}-01`,
    endDate: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export async function ensureDefaultAccount(
  db: SQLiteDatabase,
  currencyCode: string
): Promise<string> {
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM financial_accounts
     WHERE deleted_at IS NULL AND is_archived = 0 AND currency_code = ?
     ORDER BY sort_order ASC, created_at ASC LIMIT 1;`,
    currencyCode
  );
  if (existing) return existing.id;

  const id = createRecordId();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO financial_accounts (
       id, created_at, updated_at, name, account_type, currency_code,
       opening_balance_minor, include_in_budget, is_archived, sort_order
     ) VALUES (?, ?, ?, 'Main Wallet', 'cash', ?, 0, 1, 0, 0);`,
    id,
    now,
    now,
    currencyCode
  );
  return id;
}

export async function ensureCategory(
  db: SQLiteDatabase,
  name: string,
  kind: CashflowKind
): Promise<string> {
  const cleanName = name.trim() || 'Other';
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM financial_categories
     WHERE deleted_at IS NULL AND kind = ? AND lower(name) = lower(?)
     LIMIT 1;`,
    kind,
    cleanName
  );
  if (existing) return existing.id;

  const id = createRecordId();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO financial_categories (
       id, created_at, updated_at, name, kind, parent_category_id, sort_order
     ) VALUES (?, ?, ?, ?, ?, NULL, 0);`,
    id,
    now,
    now,
    cleanName,
    kind
  );
  return id;
}

export async function ensureOpenPeriod(
  db: SQLiteDatabase,
  currencyCode: string,
  date = new Date()
): Promise<string> {
  const bounds = currentMonthBounds(date);
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM budget_periods
     WHERE deleted_at IS NULL AND start_date = ? AND end_date = ? AND currency_code = ?
     LIMIT 1;`,
    bounds.startDate,
    bounds.endDate,
    currencyCode
  );
  if (existing) return existing.id;

  const id = createRecordId();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO budget_periods (
       id, created_at, updated_at, label, start_date, end_date, currency_code, status
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 'open');`,
    id,
    now,
    now,
    bounds.label,
    bounds.startDate,
    bounds.endDate,
    currencyCode
  );
  return id;
}

export async function ensureEnvelopePeriod(
  db: SQLiteDatabase,
  envelopeId: string,
  periodId: string
): Promise<string> {
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM envelope_periods
     WHERE deleted_at IS NULL AND envelope_id = ? AND budget_period_id = ?
     LIMIT 1;`,
    envelopeId,
    periodId
  );
  if (existing) return existing.id;

  const id = createRecordId();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO envelope_periods (
       id, created_at, updated_at, envelope_id, budget_period_id, opening_rollover_minor
     ) VALUES (?, ?, ?, ?, ?, 0);`,
    id,
    now,
    now,
    envelopeId,
    periodId
  );
  return id;
}

export async function ensureExtraMoneyEnvelope(
  db: SQLiteDatabase,
  currencyCode: string
): Promise<string> {
  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM budget_envelopes
     WHERE deleted_at IS NULL AND currency_code = ? AND lower(name) = lower(?)
     LIMIT 1;`,
    currencyCode,
    EXTRA_MONEY_ENVELOPE_NAME
  );
  if (existing) return existing.id;

  const id = createRecordId();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO budget_envelopes (
       id, created_at, updated_at, name, currency_code, category_id, color_token, is_archived, sort_order
     ) VALUES (?, ?, ?, ?, ?, NULL, '#D13E1E', 0, -1);`,
    id,
    now,
    now,
    EXTRA_MONEY_ENVELOPE_NAME,
    currencyCode
  );
  return id;
}
