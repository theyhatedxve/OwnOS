import type { Migration } from './schema';

export const medicineTablesMigration: Migration = {
  version: 3,
  name: '0003_create_medicine_tables',
  sql: `
    CREATE TABLE IF NOT EXISTS medications (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 120),
      form TEXT,
      strength_label TEXT,
      instructions TEXT,
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS medication_schedules (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      medication_id TEXT NOT NULL REFERENCES medications(id) ON DELETE RESTRICT,
      dose_label TEXT NOT NULL CHECK (length(trim(dose_label)) BETWEEN 1 AND 120),
      dose_units INTEGER NOT NULL DEFAULT 1 CHECK (dose_units > 0),
      schedule_rule TEXT NOT NULL CHECK (length(trim(schedule_rule)) > 0),
      timezone TEXT NOT NULL CHECK (length(trim(timezone)) > 0),
      start_date TEXT NOT NULL CHECK (length(start_date) = 10),
      end_date TEXT CHECK (end_date IS NULL OR (length(end_date) = 10 AND end_date >= start_date)),
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      reminder_lead_minutes INTEGER NOT NULL DEFAULT 0 CHECK (reminder_lead_minutes >= 0)
    );

    CREATE TABLE IF NOT EXISTS dose_occurrences (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      schedule_id TEXT NOT NULL REFERENCES medication_schedules(id) ON DELETE RESTRICT,
      scheduled_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled' CHECK (
        status IN ('scheduled', 'taken', 'skipped', 'missed')
      ),
      resolved_at INTEGER,
      UNIQUE (schedule_id, scheduled_at),
      CHECK (
        (status IN ('taken', 'skipped', 'missed') AND resolved_at IS NOT NULL)
        OR (status = 'scheduled' AND resolved_at IS NULL)
      )
    );

    CREATE TABLE IF NOT EXISTS dose_events (
      id TEXT PRIMARY KEY NOT NULL,
      occurrence_id TEXT NOT NULL REFERENCES dose_occurrences(id) ON DELETE RESTRICT,
      action TEXT NOT NULL CHECK (action IN ('taken', 'skipped', 'snoozed', 'corrected')),
      acted_at INTEGER NOT NULL,
      snooze_until INTEGER,
      notes TEXT,
      idempotency_key TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS medication_stock_movements (
      id TEXT PRIMARY KEY NOT NULL,
      medication_id TEXT NOT NULL REFERENCES medications(id) ON DELETE RESTRICT,
      change_units INTEGER NOT NULL CHECK (change_units != 0),
      movement_type TEXT NOT NULL CHECK (
        movement_type IN ('restock', 'consumed', 'correction', 'discarded')
      ),
      dose_event_id TEXT REFERENCES dose_events(id) ON DELETE RESTRICT,
      occurred_at INTEGER NOT NULL,
      note TEXT
    );

    CREATE TABLE IF NOT EXISTS refill_rules (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      medication_id TEXT NOT NULL UNIQUE REFERENCES medications(id) ON DELETE RESTRICT,
      threshold_units INTEGER NOT NULL CHECK (threshold_units >= 0),
      lead_days INTEGER CHECK (lead_days IS NULL OR lead_days >= 0),
      enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
      preferred_reminder_time TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_medications_active
      ON medications(is_active) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_med_schedules_med
      ON medication_schedules(medication_id) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_med_schedules_active_start
      ON medication_schedules(is_active, start_date) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_dose_occurrences_status_sched
      ON dose_occurrences(status, scheduled_at) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_dose_events_occurrence_acted
      ON dose_events(occurrence_id, acted_at);
    CREATE INDEX IF NOT EXISTS idx_med_stock_med_occurred
      ON medication_stock_movements(medication_id, occurred_at);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_med_stock_dose_event
      ON medication_stock_movements(dose_event_id) WHERE dose_event_id IS NOT NULL;
  `,
};
