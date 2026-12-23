import type { SQLiteDatabase } from 'expo-sqlite';

export const FINANCE_EXPORT_TABLES = [
  'financial_accounts',
  'financial_categories',
  'budget_periods',
  'budget_envelopes',
  'envelope_periods',
  'financial_transactions',
  'ledger_entries',
  'transaction_splits',
  'envelope_movements',
  'recurring_rules',
  'recurring_occurrences',
  'savings_goals',
  'goal_movements',
] as const;

function asRowArray(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null
  );
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function numOrDefault(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

// Deletes all Phase 2 finance rows in strict reverse-FK order (respecting ON DELETE RESTRICT).
export async function clearFinanceTablesInTxn(txn: SQLiteDatabase): Promise<void> {
  await txn.execAsync(`
    DELETE FROM goal_movements;
    DELETE FROM savings_goals;
    DELETE FROM recurring_occurrences;
    DELETE FROM recurring_rules;
    DELETE FROM envelope_movements;
    DELETE FROM transaction_splits;
    DELETE FROM ledger_entries;
    DELETE FROM financial_transactions;
    DELETE FROM envelope_periods;
    DELETE FROM budget_envelopes;
    DELETE FROM budget_periods;
    UPDATE financial_categories SET parent_category_id = NULL;
    DELETE FROM financial_categories;
    DELETE FROM financial_accounts;
  `);
}

// Restores all Phase 2 finance tables in parent-first FK order inside a transaction.
export async function restoreFinanceTablesInTxn(
  txn: SQLiteDatabase,
  tables: Record<string, unknown[]>,
  now: number
): Promise<void> {
  for (const row of asRowArray(tables.financial_accounts)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.name !== 'string' ||
      typeof row.account_type !== 'string' ||
      typeof row.currency_code !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO financial_accounts (
         id, created_at, updated_at, deleted_at, name, account_type,
         currency_code, opening_balance_minor, include_in_budget,
         is_archived, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.name,
      row.account_type,
      row.currency_code,
      numOrDefault(row.opening_balance_minor, 0),
      numOrDefault(row.include_in_budget, 1) === 1 ? 1 : 0,
      numOrDefault(row.is_archived, 0) === 1 ? 1 : 0,
      numOrDefault(row.sort_order, 0)
    );
  }

  // Two-pass restore for self-referencing financial_categories.
  const categoryRows = asRowArray(tables.financial_categories);
  for (const row of categoryRows) {
    if (
      typeof row.id !== 'string' ||
      typeof row.name !== 'string' ||
      typeof row.kind !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO financial_categories (
         id, created_at, updated_at, deleted_at, name, kind,
         parent_category_id, color_token, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.name,
      row.kind,
      strOrNull(row.color_token),
      numOrDefault(row.sort_order, 0)
    );
  }
  for (const row of categoryRows) {
    if (
      typeof row.id === 'string' &&
      typeof row.parent_category_id === 'string'
    ) {
      await txn.runAsync(
        'UPDATE financial_categories SET parent_category_id = ? WHERE id = ?;',
        row.parent_category_id,
        row.id
      );
    }
  }

  for (const row of asRowArray(tables.budget_periods)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.label !== 'string' ||
      typeof row.start_date !== 'string' ||
      typeof row.end_date !== 'string' ||
      typeof row.currency_code !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO budget_periods (
         id, created_at, updated_at, deleted_at, label,
         start_date, end_date, currency_code, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.label,
      row.start_date,
      row.end_date,
      row.currency_code,
      row.status === 'closed' ? 'closed' : 'open'
    );
  }

  for (const row of asRowArray(tables.budget_envelopes)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.name !== 'string' ||
      typeof row.currency_code !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO budget_envelopes (
         id, created_at, updated_at, deleted_at, name, currency_code,
         category_id, color_token, is_archived, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.name,
      row.currency_code,
      strOrNull(row.category_id),
      strOrNull(row.color_token),
      numOrDefault(row.is_archived, 0) === 1 ? 1 : 0,
      numOrDefault(row.sort_order, 0)
    );
  }

  for (const row of asRowArray(tables.envelope_periods)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.envelope_id !== 'string' ||
      typeof row.budget_period_id !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO envelope_periods (
         id, created_at, updated_at, deleted_at,
         envelope_id, budget_period_id, opening_rollover_minor
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.envelope_id,
      row.budget_period_id,
      numOrDefault(row.opening_rollover_minor, 0)
    );
  }

  for (const row of asRowArray(tables.financial_transactions)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.account_id !== 'string' ||
      typeof row.transaction_type !== 'string' ||
      typeof row.currency_code !== 'string' ||
      typeof row.idempotency_key !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO financial_transactions (
         id, created_at, updated_at, deleted_at, account_id,
         counterparty_account_id, transaction_type, status, amount_minor,
         currency_code, occurred_at, memo, merchant, source_kind,
         source_ref, idempotency_key
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.account_id,
      strOrNull(row.counterparty_account_id),
      row.transaction_type,
      row.status === 'voided' ? 'voided' : 'posted',
      numOrDefault(row.amount_minor, 1),
      row.currency_code,
      numOrDefault(row.occurred_at, now),
      strOrNull(row.memo),
      strOrNull(row.merchant),
      typeof row.source_kind === 'string' ? row.source_kind : 'manual',
      strOrNull(row.source_ref),
      row.idempotency_key
    );
  }

  for (const row of asRowArray(tables.ledger_entries)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.transaction_id !== 'string' ||
      typeof row.account_id !== 'string' ||
      typeof row.currency_code !== 'string' ||
      typeof row.signed_amount_minor !== 'number'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO ledger_entries (
         id, transaction_id, account_id, signed_amount_minor,
         currency_code, created_at
       ) VALUES (?, ?, ?, ?, ?, ?);`,
      row.id,
      row.transaction_id,
      row.account_id,
      row.signed_amount_minor,
      row.currency_code,
      numOrDefault(row.created_at, now)
    );
  }

  for (const row of asRowArray(tables.transaction_splits)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.transaction_id !== 'string' ||
      typeof row.amount_minor !== 'number'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO transaction_splits (
         id, transaction_id, category_id, envelope_period_id,
         amount_minor, memo, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      row.transaction_id,
      strOrNull(row.category_id),
      strOrNull(row.envelope_period_id),
      row.amount_minor,
      strOrNull(row.memo),
      numOrDefault(row.sort_order, 0)
    );
  }

  for (const row of asRowArray(tables.envelope_movements)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.envelope_period_id !== 'string' ||
      typeof row.movement_type !== 'string' ||
      typeof row.amount_minor !== 'number' ||
      typeof row.idempotency_key !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO envelope_movements (
         id, envelope_period_id, movement_type, amount_minor, occurred_at,
         source_id, transfer_group_id, memo, idempotency_key
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      row.envelope_period_id,
      row.movement_type,
      row.amount_minor,
      numOrDefault(row.occurred_at, now),
      strOrNull(row.source_id),
      strOrNull(row.transfer_group_id),
      strOrNull(row.memo),
      row.idempotency_key
    );
  }

  for (const row of asRowArray(tables.recurring_rules)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.name !== 'string' ||
      typeof row.account_id !== 'string' ||
      typeof row.transaction_type !== 'string' ||
      typeof row.currency_code !== 'string' ||
      typeof row.schedule_rule !== 'string' ||
      typeof row.timezone !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO recurring_rules (
         id, created_at, updated_at, deleted_at, name, account_id,
         category_id, envelope_id, transaction_type, amount_minor,
         currency_code, schedule_rule, timezone, next_due_at,
         is_active, approval_required
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.name,
      row.account_id,
      strOrNull(row.category_id),
      strOrNull(row.envelope_id),
      row.transaction_type,
      numOrDefault(row.amount_minor, 1),
      row.currency_code,
      row.schedule_rule,
      row.timezone,
      numOrNull(row.next_due_at),
      numOrDefault(row.is_active, 1) === 1 ? 1 : 0,
      numOrDefault(row.approval_required, 1) === 1 ? 1 : 0
    );
  }

  for (const row of asRowArray(tables.recurring_occurrences)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.recurring_rule_id !== 'string' ||
      typeof row.status !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO recurring_occurrences (
         id, created_at, updated_at, deleted_at, recurring_rule_id,
         due_at, status, approved_at, posted_transaction_id
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.recurring_rule_id,
      numOrDefault(row.due_at, now),
      row.status,
      numOrNull(row.approved_at),
      strOrNull(row.posted_transaction_id)
    );
  }

  for (const row of asRowArray(tables.savings_goals)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.name !== 'string' ||
      typeof row.currency_code !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO savings_goals (
         id, created_at, updated_at, deleted_at, name, target_minor,
         currency_code, target_date, status, linked_envelope_id
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.name,
      numOrDefault(row.target_minor, 1),
      row.currency_code,
      strOrNull(row.target_date),
      typeof row.status === 'string' ? row.status : 'active',
      strOrNull(row.linked_envelope_id)
    );
  }

  for (const row of asRowArray(tables.goal_movements)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.goal_id !== 'string' ||
      typeof row.amount_minor !== 'number'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO goal_movements (
         id, goal_id, amount_minor, occurred_at, note,
         source_envelope_movement_id
       ) VALUES (?, ?, ?, ?, ?, ?);`,
      row.id,
      row.goal_id,
      row.amount_minor,
      numOrDefault(row.occurred_at, now),
      strOrNull(row.note),
      strOrNull(row.source_envelope_movement_id)
    );
  }
}
