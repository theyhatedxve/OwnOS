import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import type { AccountType, CategoryKind } from './financeTypes';
import { normalizeCurrencyCode } from './ledgerRules';
import { isValidMinorInt } from './moneyMath';

export type AccountBalance = {
  id: string;
  name: string;
  accountType: AccountType;
  currencyCode: string;
  balanceMinor: number;
  isArchived: 0 | 1;
};

export type FinanceCategory = {
  id: string;
  name: string;
  kind: CategoryKind;
  parentId: string | null;
};

export async function listAccountBalances(includeArchived = false): Promise<ActionResult<AccountBalance[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const accounts = await db.getAllAsync<AccountBalance>(`
      SELECT a.id, a.name, a.account_type AS accountType,
             a.currency_code AS currencyCode, a.is_archived AS isArchived,
             a.opening_balance_minor + COALESCE((
               SELECT SUM(e.signed_amount_minor)
               FROM ledger_entries e
               JOIN financial_transactions t ON t.id = e.transaction_id
               WHERE e.account_id = a.id
                 AND t.status = 'posted'
                 AND t.deleted_at IS NULL
             ), 0) AS balanceMinor
      FROM financial_accounts a
      WHERE a.deleted_at IS NULL AND (? = 1 OR a.is_archived = 0)
      ORDER BY a.is_archived, a.sort_order, a.name COLLATE NOCASE, a.id;
    `, includeArchived ? 1 : 0);

    if (accounts.some(({ balanceMinor }) => !Number.isSafeInteger(balanceMinor))) {
      return fail('An account balance exceeds the supported integer range.');
    }

    return ok(accounts);
  } catch {
    return fail('Could not load wallets.');
  }
}

export async function createAccount(input: {
  name: string;
  accountType: AccountType;
  currencyCode: string;
  openingBalanceMinor: number;
}): Promise<ActionResult<string>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  const name = input.name.trim();
  if (!name || name.length > 120) {
    return fail('Enter a wallet name of 1 to 120 characters.');
  }

  const currency = normalizeCurrencyCode(input.currencyCode);
  if (!currency.ok) return currency;
  if (!isValidMinorInt(input.openingBalanceMinor)) {
    return fail('Enter a valid opening balance.');
  }

  try {
    const id = createRecordId();
    const now = Date.now();

    await db.runAsync(
      `INSERT INTO financial_accounts
         (id, created_at, updated_at, name, account_type, currency_code,
          opening_balance_minor)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      id, now, now, name, input.accountType, currency.data,
      input.openingBalanceMinor
    );

    return ok(id);
  } catch {
    return fail('Could not create the wallet.');
  }
}

export async function listCategories(
  kind: CategoryKind
): Promise<ActionResult<FinanceCategory[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    return ok(await db.getAllAsync<FinanceCategory>(
      `SELECT id, name, kind, parent_category_id AS parentId
       FROM financial_categories
       WHERE kind = ? AND deleted_at IS NULL
       ORDER BY sort_order, name COLLATE NOCASE, id;`,
      kind
    ));
  } catch {
    return fail('Could not load categories.');
  }
}

export async function createCategory(input: {
  name: string;
  kind: CategoryKind;
  parentId?: string;
}): Promise<ActionResult<string>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  const name = input.name.trim();
  if (!name || name.length > 120) {
    return fail('Enter a category name of 1 to 120 characters.');
  }

  try {
    const id = createRecordId();
    const now = Date.now();
    const parentId = input.parentId ?? null;

    const result = await db.runAsync(
      `INSERT INTO financial_categories
         (id, created_at, updated_at, name, kind, parent_category_id)
       SELECT ?, ?, ?, ?, ?, ?
       WHERE ? IS NULL OR EXISTS (
         SELECT 1 FROM financial_categories
         WHERE id = ? AND kind = ? AND deleted_at IS NULL
       );`,
      id, now, now, name, input.kind, parentId, parentId, parentId, input.kind
    );

    return result.changes === 1
      ? ok(id)
      : fail('Choose a parent category of the same kind.');
  } catch {
    return fail('Could not create the category.');
  }
}

export async function updateAccount(input: {
  id: string;
  name: string;
  isArchived: boolean;
}): Promise<ActionResult<string>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');
  const name = input.name.trim();
  if (!name || name.length > 120) return fail('Enter a wallet name of 1 to 120 characters.');

  try {
    const result = await db.runAsync(
      `UPDATE financial_accounts SET name = ?, is_archived = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL;`,
      name, input.isArchived ? 1 : 0, Date.now(), input.id
    );
    return result.changes === 1 ? ok(input.id) : fail('Wallet not found.');
  } catch {
    return fail('Could not update the wallet.');
  }
}

export async function updateCategory(input: {
  id: string;
  name: string;
  parentId?: string;
}): Promise<ActionResult<string>> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');
  const name = input.name.trim();
  if (!name || name.length > 120) return fail('Enter a category name of 1 to 120 characters.');

  try {
    const parent = input.parentId ?? null;
    const result = await db.runAsync(
      `WITH RECURSIVE descendants(id) AS (
         SELECT ?
         UNION
         SELECT c.id FROM financial_categories c JOIN descendants d ON c.parent_category_id = d.id
       )
       UPDATE financial_categories
       SET name = ?, parent_category_id = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL
         AND (? IS NULL OR EXISTS (
           SELECT 1 FROM financial_categories p
           WHERE p.id = ? AND p.kind = financial_categories.kind AND p.deleted_at IS NULL
             AND p.id NOT IN (SELECT id FROM descendants)
         ));`,
      input.id, name, parent, Date.now(), input.id, parent, parent
    );
    return result.changes === 1
      ? ok(input.id)
      : fail('Choose a parent of the same kind that is outside this category’s branch.');
  } catch {
    return fail('Could not update the category.');
  }
}
