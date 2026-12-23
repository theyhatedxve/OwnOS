import { runSessionWrite } from '../auth/authService';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { buildExpensePostingPlan, checkEnvelopeOverspend } from './ledgerRules';
import { formatDueDate } from './recurringRules';
import { matchesOverspendWarning, type OverspendWarning } from './transactionRepository';
import { readEnvelopeAvailableForPeriod } from './transactionStorage';

export type ApproveOccurrenceOutcome =
  | { status: 'approved'; transactionId: string }
  | { status: 'overspend_confirmation_required'; warning: OverspendWarning };

export async function approveRecurringOccurrence(
  occurrenceId: string,
  reviewedWarning?: OverspendWarning
): Promise<ActionResult<ApproveOccurrenceOutcome>> {
  return runSessionWrite<ApproveOccurrenceOutcome>(async (db) => {
    const occurrence = await db.getFirstAsync<{
      id: string;
      status: string;
      dueAt: number;
      postedTransactionId: string | null;
      ruleName: string;
      accountId: string;
      categoryId: string | null;
      envelopeId: string | null;
      amountMinor: number;
      currencyCode: string;
    }>(
      `SELECT o.id, o.status, o.due_at AS dueAt,
              o.posted_transaction_id AS postedTransactionId,
              r.name AS ruleName, r.account_id AS accountId,
              r.category_id AS categoryId, r.envelope_id AS envelopeId,
              r.amount_minor AS amountMinor, r.currency_code AS currencyCode
       FROM recurring_occurrences o
       JOIN recurring_rules r ON r.id = o.recurring_rule_id
       WHERE o.id = ? AND o.deleted_at IS NULL AND r.deleted_at IS NULL;`,
      occurrenceId
    );

    if (!occurrence) return fail('Recurring bill occurrence not found.');

    if (occurrence.status === 'approved' && occurrence.postedTransactionId) {
      return ok({
        status: 'approved',
        transactionId: occurrence.postedTransactionId,
      });
    }

    if (occurrence.status !== 'pending') {
      return fail('This recurring bill occurrence is no longer pending.');
    }

    const wallet = await db.getFirstAsync<{ currencyCode: string }>(
      `SELECT currency_code AS currencyCode
       FROM financial_accounts
       WHERE id = ? AND is_archived = 0 AND deleted_at IS NULL;`,
      occurrence.accountId
    );
    if (!wallet) {
      return fail('The wallet for this recurring bill is archived or missing.');
    }

    let envelopePeriodId: string | null = null;
    const envelopeAvailableByPeriodId: Record<string, number> = {};

    if (occurrence.envelopeId) {
      const envelope = await db.getFirstAsync<{
        id: string;
        name: string;
        currencyCode: string;
      }>(
        `SELECT id, name, currency_code AS currencyCode
         FROM budget_envelopes
         WHERE id = ? AND is_archived = 0 AND deleted_at IS NULL;`,
        occurrence.envelopeId
      );

      if (envelope && envelope.currencyCode === wallet.currencyCode) {
        const dueDate = formatDueDate(occurrence.dueAt);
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
          dueDate,
          dueDate
        );

        if (!period) {
          return fail(
            'Create an open budget period for this bill date before approving.'
          );
        }

        const existingPeriod = await db.getFirstAsync<{ id: string }>(
          `SELECT id
           FROM envelope_periods
           WHERE envelope_id = ?
             AND budget_period_id = ?
             AND deleted_at IS NULL;`,
          envelope.id,
          period.id
        );

        let currentAvailableMinor = 0;
        if (existingPeriod) {
          const balance = await readEnvelopeAvailableForPeriod(db, existingPeriod.id);
          if (!balance.ok) return balance;
          currentAvailableMinor = balance.data;
        }

        const preview = checkEnvelopeOverspend(
          existingPeriod?.id ?? 'pending',
          currentAvailableMinor,
          occurrence.amountMinor,
          wallet.currencyCode,
          true
        );
        if (!preview.ok) return preview;

        if (preview.data.isOverspent) {
          const warning: OverspendWarning = {
            postingId: 'recurring:' + occurrence.id,
            budgetPeriodId: period.id,
            envelopeId: envelope.id,
            envelopeName: envelope.name,
            currencyCode: wallet.currencyCode,
            currentAvailableMinor,
            requestedMinor: occurrence.amountMinor,
            projectedAvailableMinor: preview.data.projectedAvailableMinor,
            shortfallMinor: preview.data.shortfallMinor,
          };
          if (!matchesOverspendWarning(reviewedWarning, warning)) {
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
    }

    const plan = buildExpensePostingPlan({
      accountId: occurrence.accountId,
      currencyCode: wallet.currencyCode,
      amountMinor: occurrence.amountMinor,
      occurredAt: occurrence.dueAt,
      memo: `Recurring bill: ${occurrence.ruleName}`,
      sourceKind: 'recurring_approval',
      sourceRef: occurrence.id,
      idempotencyKey: `recurring:${occurrence.id}`,
      splits: [
        {
          categoryId: occurrence.categoryId,
          categoryKind: occurrence.categoryId ? 'expense' : null,
          envelopePeriodId,
          amountMinor: occurrence.amountMinor,
        },
      ],
      envelopeAvailableByPeriodId,
      confirmOverspend: Boolean(reviewedWarning),
    });
    if (!plan.ok) return plan;

    const posting = plan.data.posting;
    const transactionId = createRecordId();
    const now = Date.now();

    await db.runAsync(
      `INSERT INTO financial_transactions (
         id, created_at, updated_at, account_id, counterparty_account_id,
         transaction_type, amount_minor, currency_code, occurred_at, memo,
         merchant, source_kind, source_ref, idempotency_key
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      transactionId,
      now,
      now,
      posting.accountId,
      posting.counterpartyAccountId,
      posting.transactionType,
      posting.amountMinor,
      posting.currencyCode,
      posting.occurredAt,
      posting.memo,
      posting.merchant,
      posting.sourceKind,
      posting.sourceRef,
      posting.idempotencyKey
    );

    for (const entry of posting.ledgerEntries) {
      await db.runAsync(
        `INSERT INTO ledger_entries (
           id, transaction_id, account_id, signed_amount_minor, currency_code, created_at
         ) VALUES (?, ?, ?, ?, ?, ?);`,
        createRecordId(),
        transactionId,
        entry.accountId,
        entry.signedAmountMinor,
        entry.currencyCode,
        now
      );
    }

    for (const split of posting.splits) {
      await db.runAsync(
        `INSERT INTO transaction_splits (
           id, transaction_id, category_id, envelope_period_id, amount_minor, memo, sort_order
         ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        createRecordId(),
        transactionId,
        split.categoryId,
        split.envelopePeriodId,
        split.amountMinor,
        split.memo,
        split.sortOrder
      );
    }

    await db.runAsync(
      `UPDATE recurring_occurrences
       SET status = 'approved',
           approved_at = ?,
           posted_transaction_id = ?,
           updated_at = ?
       WHERE id = ? AND status = 'pending';`,
      now,
      transactionId,
      now,
      occurrence.id
    );

    return ok({ status: 'approved', transactionId });
  });
}
