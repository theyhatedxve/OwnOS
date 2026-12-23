import type { Migration } from './schema';

export const financeTablesMigration: Migration = {
  version: 2,
  name: '0002_create_finance_tables',
  sql: `
    CREATE TABLE IF NOT EXISTS financial_accounts (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
      account_type TEXT NOT NULL CHECK (account_type IN ('cash', 'bank', 'ewallet', 'other')),
      currency_code TEXT NOT NULL CHECK (length(trim(currency_code)) = 3),
      opening_balance_minor INTEGER NOT NULL DEFAULT 0,
      include_in_budget INTEGER NOT NULL DEFAULT 1 CHECK (include_in_budget IN (0, 1)),
      is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS financial_categories (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
      kind TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
      parent_category_id TEXT REFERENCES financial_categories(id) ON DELETE RESTRICT,
      color_token TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      CHECK (parent_category_id IS NULL OR parent_category_id != id)
    );

    CREATE TABLE IF NOT EXISTS budget_periods (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      label TEXT NOT NULL CHECK (length(trim(label)) BETWEEN 1 AND 120),
      start_date TEXT NOT NULL CHECK (length(start_date) = 10),
      end_date TEXT NOT NULL CHECK (length(end_date) = 10),
      currency_code TEXT NOT NULL CHECK (length(trim(currency_code)) = 3),
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
      CHECK (start_date <= end_date),
      UNIQUE (start_date, end_date, currency_code)
    );

    CREATE TABLE IF NOT EXISTS budget_envelopes (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
      currency_code TEXT NOT NULL CHECK (length(trim(currency_code)) = 3),
      category_id TEXT REFERENCES financial_categories(id) ON DELETE SET NULL,
      color_token TEXT,
      is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS envelope_periods (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      envelope_id TEXT NOT NULL REFERENCES budget_envelopes(id) ON DELETE RESTRICT,
      budget_period_id TEXT NOT NULL REFERENCES budget_periods(id) ON DELETE RESTRICT,
      opening_rollover_minor INTEGER NOT NULL DEFAULT 0,
      UNIQUE (envelope_id, budget_period_id)
    );

    CREATE TABLE IF NOT EXISTS financial_transactions (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      account_id TEXT NOT NULL REFERENCES financial_accounts(id) ON DELETE RESTRICT,
      counterparty_account_id TEXT REFERENCES financial_accounts(id) ON DELETE RESTRICT,
      transaction_type TEXT NOT NULL CHECK (
        transaction_type IN ('income', 'expense', 'transfer', 'adjustment')
      ),
      status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('posted', 'voided')),
      amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
      currency_code TEXT NOT NULL CHECK (length(trim(currency_code)) = 3),
      occurred_at INTEGER NOT NULL,
      memo TEXT,
      merchant TEXT,
      source_kind TEXT NOT NULL DEFAULT 'manual' CHECK (
        source_kind IN ('manual', 'recurring_approval', 'reversal', 'opening_adjustment')
      ),
      source_ref TEXT,
      idempotency_key TEXT NOT NULL UNIQUE,
      CHECK (
        (transaction_type = 'transfer' AND counterparty_account_id IS NOT NULL AND counterparty_account_id != account_id)
        OR (transaction_type != 'transfer' AND counterparty_account_id IS NULL)
      )
    );

    CREATE TABLE IF NOT EXISTS ledger_entries (
      id TEXT PRIMARY KEY NOT NULL,
      transaction_id TEXT NOT NULL REFERENCES financial_transactions(id) ON DELETE RESTRICT,
      account_id TEXT NOT NULL REFERENCES financial_accounts(id) ON DELETE RESTRICT,
      signed_amount_minor INTEGER NOT NULL CHECK (signed_amount_minor != 0),
      currency_code TEXT NOT NULL CHECK (length(trim(currency_code)) = 3),
      created_at INTEGER NOT NULL,
      UNIQUE (transaction_id, account_id)
    );

    CREATE TABLE IF NOT EXISTS transaction_splits (
      id TEXT PRIMARY KEY NOT NULL,
      transaction_id TEXT NOT NULL REFERENCES financial_transactions(id) ON DELETE RESTRICT,
      category_id TEXT REFERENCES financial_categories(id) ON DELETE RESTRICT,
      envelope_period_id TEXT REFERENCES envelope_periods(id) ON DELETE RESTRICT,
      amount_minor INTEGER NOT NULL CHECK (amount_minor != 0),
      memo TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS envelope_movements (
      id TEXT PRIMARY KEY NOT NULL,
      envelope_period_id TEXT NOT NULL REFERENCES envelope_periods(id) ON DELETE RESTRICT,
      movement_type TEXT NOT NULL CHECK (
        movement_type IN ('allocate', 'release', 'transfer_in', 'transfer_out', 'adjustment')
      ),
      amount_minor INTEGER NOT NULL CHECK (amount_minor != 0),
      occurred_at INTEGER NOT NULL,
      source_id TEXT,
      transfer_group_id TEXT,
      memo TEXT,
      idempotency_key TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS recurring_rules (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
      account_id TEXT NOT NULL REFERENCES financial_accounts(id) ON DELETE RESTRICT,
      category_id TEXT REFERENCES financial_categories(id) ON DELETE SET NULL,
      envelope_id TEXT REFERENCES budget_envelopes(id) ON DELETE SET NULL,
      transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income', 'expense')),
      amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
      currency_code TEXT NOT NULL CHECK (length(trim(currency_code)) = 3),
      schedule_rule TEXT NOT NULL CHECK (length(trim(schedule_rule)) > 0),
      timezone TEXT NOT NULL CHECK (length(trim(timezone)) > 0),
      next_due_at INTEGER,
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      approval_required INTEGER NOT NULL DEFAULT 1 CHECK (approval_required IN (0, 1)),
      CHECK (transaction_type != 'expense' OR approval_required = 1)
    );

    CREATE TABLE IF NOT EXISTS recurring_occurrences (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      recurring_rule_id TEXT NOT NULL REFERENCES recurring_rules(id) ON DELETE RESTRICT,
      due_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'approved', 'skipped', 'cancelled')
      ),
      approved_at INTEGER,
      posted_transaction_id TEXT UNIQUE REFERENCES financial_transactions(id) ON DELETE RESTRICT,
      UNIQUE (recurring_rule_id, due_at),
      CHECK (
        (status = 'approved' AND posted_transaction_id IS NOT NULL AND approved_at IS NOT NULL)
        OR (status != 'approved' AND posted_transaction_id IS NULL)
      )
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
      target_minor INTEGER NOT NULL CHECK (target_minor > 0),
      currency_code TEXT NOT NULL CHECK (length(trim(currency_code)) = 3),
      target_date TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
      linked_envelope_id TEXT REFERENCES budget_envelopes(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS goal_movements (
      id TEXT PRIMARY KEY NOT NULL,
      goal_id TEXT NOT NULL REFERENCES savings_goals(id) ON DELETE RESTRICT,
      amount_minor INTEGER NOT NULL CHECK (amount_minor != 0),
      occurred_at INTEGER NOT NULL,
      note TEXT,
      source_envelope_movement_id TEXT REFERENCES envelope_movements(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_financial_accounts_active
      ON financial_accounts(is_archived, sort_order) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_financial_categories_kind_parent
      ON financial_categories(kind, parent_category_id) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_financial_tx_occurred
      ON financial_transactions(occurred_at DESC) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_financial_tx_account_occurred
      ON financial_transactions(account_id, occurred_at DESC) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_financial_tx_status_type
      ON financial_transactions(status, transaction_type) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_financial_tx_source
      ON financial_transactions(source_kind, source_ref) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_ledger_entries_account_created
      ON ledger_entries(account_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_ledger_entries_tx
      ON ledger_entries(transaction_id);
    CREATE INDEX IF NOT EXISTS idx_tx_splits_tx
      ON transaction_splits(transaction_id);
    CREATE INDEX IF NOT EXISTS idx_tx_splits_envelope_period
      ON transaction_splits(envelope_period_id);
    CREATE INDEX IF NOT EXISTS idx_tx_splits_category
      ON transaction_splits(category_id);
    CREATE INDEX IF NOT EXISTS idx_budget_periods_currency_start
      ON budget_periods(currency_code, start_date) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_budget_envelopes_currency_archived
      ON budget_envelopes(currency_code, is_archived) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_envelope_periods_period
      ON envelope_periods(budget_period_id) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_envelope_movements_period_occurred
      ON envelope_movements(envelope_period_id, occurred_at);
    CREATE INDEX IF NOT EXISTS idx_envelope_movements_transfer_group
      ON envelope_movements(transfer_group_id);
    CREATE INDEX IF NOT EXISTS idx_recurring_rules_active_due
      ON recurring_rules(is_active, next_due_at) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_recurring_occurrences_status_due
      ON recurring_occurrences(status, due_at) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_savings_goals_status_target
      ON savings_goals(status, target_date) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_goal_movements_goal_occurred
      ON goal_movements(goal_id, occurred_at);
  `,
};
