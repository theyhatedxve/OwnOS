import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { isValidMinorInt } from './moneyMath';
import {
  advanceDueDate,
  endOfLocalTodayMs,
  MAX_MATERIALIZE_OCCURRENCES_PER_SYNC,
  type RecurringCadence,
} from './recurringRules';

export { type ApproveOccurrenceOutcome, approveRecurringOccurrence } from './recurringApproval';

export type RecurringRuleView = {
  id: string;
  name: string;
  accountId: string;
  walletName: string;
  categoryId: string | null;
  categoryName: string | null;
  envelopeId: string | null;
  envelopeName: string | null;
  amountMinor: number;
  currencyCode: string;
  cadence: RecurringCadence;
  nextDueAt: number | null;
  isActive: 0 | 1;
};

export type PendingOccurrenceView = {
  id: string;
  ruleId: string;
  ruleName: string;
  walletName: string;
  categoryName: string | null;
  envelopeName: string | null;
  amountMinor: number;
  currencyCode: string;
  dueAt: number;
};

export type CreateRecurringRuleInput = {
  name: string;
  accountId: string;
  categoryId: string;
  envelopeId?: string;
  amountMinor: number;
  cadence: RecurringCadence;
  firstDueAt: number;
};

function parseCadence(rule: string): RecurringCadence {
  return rule === 'weekly' ? 'weekly' : 'monthly';
}

export async function createRecurringRule(
  input: CreateRecurringRuleInput
): Promise<ActionResult<string>> {
  const name = input.name.trim();
  if (!name || name.length > 120) {
    return fail('Enter a recurring bill name of 1 to 120 characters.');
  }

  if (!isValidMinorInt(input.amountMinor) || input.amountMinor <= 0) {
    return fail('Enter an amount greater than zero.');
  }

  if (!Number.isSafeInteger(input.firstDueAt) || input.firstDueAt < 0) {
    return fail('Enter a valid first due date.');
  }

  const envelopeId = input.envelopeId?.trim() || null;

  return runSessionWrite(async (db) => {
    const wallet = await db.getFirstAsync<{ currencyCode: string }>(
      `SELECT currency_code AS currencyCode
       FROM financial_accounts
       WHERE id = ? AND is_archived = 0 AND deleted_at IS NULL;`,
      input.accountId
    );
    if (!wallet) return fail('Choose an active wallet.');

    const category = await db.getFirstAsync<{ id: string }>(
      `SELECT id
       FROM financial_categories
       WHERE id = ? AND kind = 'expense' AND deleted_at IS NULL;`,
      input.categoryId
    );
    if (!category) return fail('Choose an expense category.');

    if (envelopeId) {
      const envelope = await db.getFirstAsync<{ currencyCode: string }>(
        `SELECT currency_code AS currencyCode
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
    }

    const id = createRecordId();
    const now = Date.now();
    const timezone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

    await db.runAsync(
      `INSERT INTO recurring_rules (
         id, created_at, updated_at, name, account_id, category_id,
         envelope_id, transaction_type, amount_minor, currency_code,
         schedule_rule, timezone, next_due_at, is_active, approval_required
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'expense', ?, ?, ?, ?, ?, 1, 1);`,
      id,
      now,
      now,
      name,
      input.accountId,
      input.categoryId,
      envelopeId,
      input.amountMinor,
      wallet.currencyCode,
      input.cadence,
      timezone,
      input.firstDueAt
    );

    return ok(id);
  });
}

export async function toggleRecurringRuleActive(
  ruleId: string,
  isActive: boolean
): Promise<ActionResult<string>> {
  return runSessionWrite(async (db) => {
    const result = await db.runAsync(
      `UPDATE recurring_rules
       SET is_active = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL;`,
      isActive ? 1 : 0,
      Date.now(),
      ruleId
    );
    return result.changes === 1
      ? ok(ruleId)
      : fail('Recurring rule not found.');
  });
}

// Materializes due pending occurrences without posting any ledger entries.
export async function syncDueRecurringOccurrences(
  nowMs = Date.now()
): Promise<ActionResult<number>> {
  const cutoffMs = endOfLocalTodayMs(nowMs);

  return runSessionWrite(async (db) => {
    const dueRules = await db.getAllAsync<{
      id: string;
      scheduleRule: string;
      nextDueAt: number;
    }>(
      `SELECT id, schedule_rule AS scheduleRule, next_due_at AS nextDueAt
       FROM recurring_rules
       WHERE is_active = 1
         AND deleted_at IS NULL
         AND next_due_at IS NOT NULL
         AND next_due_at <= ?;`,
      cutoffMs
    );

    let createdCount = 0;

    for (const rule of dueRules) {
      const cadence = parseCadence(rule.scheduleRule);
      let cursor = rule.nextDueAt;
      let steps = 0;

      while (
        cursor <= cutoffMs &&
        steps < MAX_MATERIALIZE_OCCURRENCES_PER_SYNC
      ) {
        const now = Date.now();
        const insertResult = await db.runAsync(
          `INSERT OR IGNORE INTO recurring_occurrences (
             id, created_at, updated_at, recurring_rule_id, due_at, status
           ) VALUES (?, ?, ?, ?, ?, 'pending');`,
          createRecordId(),
          now,
          now,
          rule.id,
          cursor
        );

        if (insertResult.changes === 1) {
          createdCount += 1;
        }

        cursor = advanceDueDate(cursor, cadence);
        steps += 1;
      }

      await db.runAsync(
        `UPDATE recurring_rules
         SET next_due_at = ?, updated_at = ?
         WHERE id = ?;`,
        cursor,
        Date.now(),
        rule.id
      );
    }

    return ok(createdCount);
  });
}

export async function listRecurringData(): Promise<
  ActionResult<{
    rules: RecurringRuleView[];
    pending: PendingOccurrenceView[];
  }>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const [rules, pending] = await Promise.all([
      db.getAllAsync<RecurringRuleView>(`
        SELECT r.id, r.name, r.account_id AS accountId,
               a.name AS walletName, r.category_id AS categoryId,
               c.name AS categoryName, r.envelope_id AS envelopeId,
               e.name AS envelopeName, r.amount_minor AS amountMinor,
               r.currency_code AS currencyCode, r.schedule_rule AS cadence,
               r.next_due_at AS nextDueAt, r.is_active AS isActive
        FROM recurring_rules r
        JOIN financial_accounts a ON a.id = r.account_id
        LEFT JOIN financial_categories c ON c.id = r.category_id
        LEFT JOIN budget_envelopes e ON e.id = r.envelope_id
        WHERE r.deleted_at IS NULL
        ORDER BY r.is_active DESC, r.next_due_at ASC, r.name COLLATE NOCASE;
      `),
      db.getAllAsync<PendingOccurrenceView>(`
        SELECT o.id, o.recurring_rule_id AS ruleId, r.name AS ruleName,
               a.name AS walletName, c.name AS categoryName,
               e.name AS envelopeName, r.amount_minor AS amountMinor,
               r.currency_code AS currencyCode, o.due_at AS dueAt
        FROM recurring_occurrences o
        JOIN recurring_rules r ON r.id = o.recurring_rule_id
        JOIN financial_accounts a ON a.id = r.account_id
        LEFT JOIN financial_categories c ON c.id = r.category_id
        LEFT JOIN budget_envelopes e ON e.id = r.envelope_id
        WHERE o.status = 'pending'
          AND o.deleted_at IS NULL
          AND r.deleted_at IS NULL
        ORDER BY o.due_at ASC, o.id ASC;
      `),
    ]);

    return ok({ rules, pending });
  } catch {
    return fail('Could not load recurring bills.');
  }
}

export async function skipRecurringOccurrence(
  occurrenceId: string
): Promise<ActionResult<string>> {
  return runSessionWrite(async (db) => {
    const result = await db.runAsync(
      `UPDATE recurring_occurrences
       SET status = 'skipped', updated_at = ?
       WHERE id = ? AND status = 'pending' AND deleted_at IS NULL;`,
      Date.now(),
      occurrenceId
    );
    return result.changes === 1
      ? ok(occurrenceId)
      : fail('Pending occurrence not found or already resolved.');
  });
}
