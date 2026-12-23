export type Migration = {
  version: number;
  name: string;
  sql: string;
};

export const initialCoreTablesMigration: Migration = {
  version: 1,
  name: '0001_create_core_tables',
  sql: `
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_security_events (
      id TEXT PRIMARY KEY NOT NULL,
      event_type TEXT NOT NULL,
      occurred_at INTEGER NOT NULL,
      result TEXT NOT NULL,
      metadata_json TEXT
    );

    CREATE TABLE IF NOT EXISTS backup_history (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      format_version INTEGER NOT NULL,
      created_for_schema INTEGER NOT NULL,
      display_name TEXT NOT NULL,
      destination_label TEXT,
      result TEXT NOT NULL CHECK (result IN ('started', 'succeeded', 'failed')),
      file_size_bytes INTEGER CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0),
      file_sha256 TEXT,
      completed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS restore_history (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      backup_hash TEXT NOT NULL,
      format_version INTEGER NOT NULL,
      result TEXT NOT NULL CHECK (result IN ('previewed', 'succeeded', 'failed', 'cancelled')),
      restored_at INTEGER,
      failure_code TEXT
    );

    CREATE TABLE IF NOT EXISTS notification_jobs (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      owner_type TEXT NOT NULL CHECK (
        owner_type IN (
          'calendar_event',
          'medication_schedule',
          'dose_occurrence',
          'recurring_occurrence',
          'refill_rule',
          'task'
        )
      ),
      owner_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      fire_at INTEGER NOT NULL,
      timezone TEXT NOT NULL,
      payload_ref TEXT,
      os_notification_id TEXT,
      state TEXT NOT NULL CHECK (state IN ('pending', 'scheduled', 'fired', 'cancelled', 'failed')),
      generation INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      display_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
      encrypted_local_uri TEXT NOT NULL,
      content_sha256 TEXT NOT NULL,
      encryption_version INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attachment_links (
      id TEXT PRIMARY KEY NOT NULL,
      attachment_id TEXT NOT NULL REFERENCES attachments(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE (attachment_id, target_type, target_id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
      description TEXT,
      status TEXT NOT NULL CHECK (status IN ('open', 'in_progress', 'done', 'archived')),
      priority INTEGER NOT NULL DEFAULT 0,
      due_at INTEGER,
      due_timezone TEXT,
      completed_at INTEGER,
      sort_order INTEGER NOT NULL DEFAULT 0,
      parent_task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
      CHECK (parent_task_id IS NULL OR parent_task_id != id)
    );

    CREATE TABLE IF NOT EXISTS task_checklist_items (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      label TEXT NOT NULL CHECK (length(trim(label)) > 0),
      is_done INTEGER NOT NULL DEFAULT 0 CHECK (is_done IN (0, 1)),
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      format TEXT NOT NULL DEFAULT 'markdown' CHECK (format IN ('markdown', 'plain')),
      is_pinned INTEGER NOT NULL DEFAULT 0 CHECK (is_pinned IN (0, 1)),
      last_edited_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS note_revisions (
      id TEXT PRIMARY KEY NOT NULL,
      note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      captured_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS calendar_events (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      title TEXT NOT NULL CHECK (length(trim(title)) > 0),
      description TEXT,
      start_at INTEGER NOT NULL,
      end_at INTEGER NOT NULL,
      timezone TEXT NOT NULL,
      all_day INTEGER NOT NULL DEFAULT 0 CHECK (all_day IN (0, 1)),
      location_text TEXT,
      recurrence_rule TEXT,
      CHECK (end_at >= start_at)
    );

    CREATE TABLE IF NOT EXISTS event_reminders (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      event_id TEXT NOT NULL REFERENCES calendar_events(id) ON DELETE CASCADE,
      offset_minutes INTEGER NOT NULL CHECK (offset_minutes >= 0),
      enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      name TEXT NOT NULL CHECK (length(trim(name)) > 0),
      parent_folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      color_token TEXT,
      CHECK (parent_folder_id IS NULL OR parent_folder_id != id)
    );

    CREATE TABLE IF NOT EXISTS folder_memberships (
      id TEXT PRIMARY KEY NOT NULL,
      folder_id TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      UNIQUE (folder_id, target_type, target_id)
    );

    CREATE TABLE IF NOT EXISTS record_links (
      id TEXT PRIMARY KEY NOT NULL,
      source_type TEXT NOT NULL,
      source_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      relation TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE (source_type, source_id, target_type, target_id, relation)
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_status_due ON tasks(status, due_at) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_notes_pinned_edited ON notes(is_pinned DESC, last_edited_at DESC) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_calendar_events_range ON calendar_events(start_at, end_at) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_notification_jobs_state_fire ON notification_jobs(state, fire_at) WHERE deleted_at IS NULL;
  `,
};
