import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { normalizeCurrencyCode } from './ledgerRules';

export type BudgetEnvelope = {
  id: string;
  name: string;
  currencyCode: string;
  categoryId: string | null;
};

export type CreateEnvelopeInput = {
  name: string;
  currencyCode: string;
  categoryId?: string;
};

export async function listEnvelopes(): Promise<
  ActionResult<BudgetEnvelope[]>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const envelopes = await db.getAllAsync<BudgetEnvelope>(`
      SELECT
        id,
        name,
        currency_code AS currencyCode,
        category_id AS categoryId
      FROM budget_envelopes
      WHERE deleted_at IS NULL
        AND is_archived = 0
      ORDER BY sort_order, name COLLATE NOCASE, id;
    `);

    return ok(envelopes);
  } catch {
    return fail('Could not load budget envelopes.');
  }
}

export async function createEnvelope(
  input: CreateEnvelopeInput
): Promise<ActionResult<string>> {
  const name = input.name.trim();

  if (!name || name.length > 120) {
    return fail('Enter an envelope name of 1 to 120 characters.');
  }

  const currency = normalizeCurrencyCode(input.currencyCode);
  if (!currency.ok) return currency;

  const categoryId = input.categoryId?.trim() || null;

  return runSessionWrite(async (db) => {
    if (categoryId) {
      const category = await db.getFirstAsync<{ id: string }>(
        `SELECT id
         FROM financial_categories
         WHERE id = ?
           AND kind = 'expense'
           AND deleted_at IS NULL;`,
        categoryId
      );

      if (!category) {
        return fail('Choose an existing expense category.');
      }
    }

    const id = createRecordId();
    const now = Date.now();

    await db.runAsync(
      `INSERT INTO budget_envelopes (
         id,
         created_at,
         updated_at,
         name,
         currency_code,
         category_id
       ) VALUES (?, ?, ?, ?, ?, ?);`,
      id,
      now,
      now,
      name,
      currency.data,
      categoryId
    );

    return ok(id);
  });
}
