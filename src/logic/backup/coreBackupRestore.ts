import type { SQLiteDatabase } from 'expo-sqlite';
import { type BackupPayload } from './backupFormat';

function asRowArray(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null
  );
}

export function strOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function numOrDefault(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export async function restoreCoreTablesInTxn(
  txn: SQLiteDatabase,
  tables: BackupPayload['tables'],
  now: number
) {
  // 2. Restore app_settings.
  for (const row of asRowArray(tables.app_settings)) {
    if (typeof row.key !== 'string' || typeof row.value_json !== 'string') {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      'INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?);',
      row.key,
      row.value_json,
      numOrDefault(row.updated_at, now)
    );
  }

  // 3. Restore notes & note_revisions.
  for (const row of asRowArray(tables.notes)) {
    if (typeof row.id !== 'string') throw new Error('Invalid record in backup.');
    await txn.runAsync(
      `INSERT INTO notes (
         id, created_at, updated_at, deleted_at,
         title, body, format, is_pinned, last_edited_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      typeof row.title === 'string' ? row.title : '',
      typeof row.body === 'string' ? row.body : '',
      row.format === 'plain' ? 'plain' : 'markdown',
      numOrDefault(row.is_pinned, 0) === 1 ? 1 : 0,
      numOrDefault(row.last_edited_at, now)
    );
  }

  for (const row of asRowArray(tables.note_revisions)) {
    if (typeof row.id !== 'string' || typeof row.note_id !== 'string') {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      'INSERT INTO note_revisions (id, note_id, title, body, captured_at) VALUES (?, ?, ?, ?, ?);',
      row.id,
      row.note_id,
      typeof row.title === 'string' ? row.title : '',
      typeof row.body === 'string' ? row.body : '',
      numOrDefault(row.captured_at, now)
    );
  }

  // 4. Two-pass restore for tasks (handles self-referencing parent_task_id safely).
  const taskRows = asRowArray(tables.tasks);
  for (const row of taskRows) {
    if (typeof row.id !== 'string' || typeof row.title !== 'string') throw new Error('Invalid record in backup.');
    await txn.runAsync(
      `INSERT INTO tasks (
         id, created_at, updated_at, deleted_at,
         title, description, status, priority,
         due_at, due_timezone, completed_at, sort_order, parent_task_id
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.title,
      strOrNull(row.description),
      typeof row.status === 'string' ? row.status : 'open',
      numOrDefault(row.priority, 0),
      numOrNull(row.due_at),
      strOrNull(row.due_timezone),
      numOrNull(row.completed_at),
      numOrDefault(row.sort_order, 0)
    );
  }

  for (const row of taskRows) {
    if (typeof row.id === 'string' && typeof row.parent_task_id === 'string') {
      await txn.runAsync(
        'UPDATE tasks SET parent_task_id = ? WHERE id = ?;',
        row.parent_task_id,
        row.id
      );
    }
  }

  // 5. Restore task_checklist_items.
  for (const row of asRowArray(tables.task_checklist_items)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.task_id !== 'string' ||
      typeof row.label !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO task_checklist_items (
         id, created_at, updated_at, deleted_at,
         task_id, label, is_done, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.task_id,
      row.label,
      numOrDefault(row.is_done, 0) === 1 ? 1 : 0,
      numOrDefault(row.sort_order, 0)
    );
  }

  // 6. Restore calendar_events & event_reminders.
  for (const row of asRowArray(tables.calendar_events)) {
    if (typeof row.id !== 'string' || typeof row.title !== 'string') throw new Error('Invalid record in backup.');
    await txn.runAsync(
      `INSERT INTO calendar_events (
         id, created_at, updated_at, deleted_at,
         title, description, start_at, end_at,
         timezone, all_day, location_text, recurrence_rule
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.title,
      strOrNull(row.description),
      numOrDefault(row.start_at, now),
      numOrDefault(row.end_at, now),
      typeof row.timezone === 'string' ? row.timezone : 'UTC',
      numOrDefault(row.all_day, 0) === 1 ? 1 : 0,
      strOrNull(row.location_text),
      strOrNull(row.recurrence_rule)
    );
  }

  for (const row of asRowArray(tables.event_reminders)) {
    if (typeof row.id !== 'string' || typeof row.event_id !== 'string') {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT INTO event_reminders (
         id, created_at, updated_at, deleted_at,
         event_id, offset_minutes, enabled
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.event_id,
      numOrDefault(row.offset_minutes, 0),
      numOrDefault(row.enabled, 1) === 1 ? 1 : 0
    );
  }

  // 7. Two-pass restore for folders & folder_memberships.
  const folderRows = asRowArray(tables.folders);
  for (const row of folderRows) {
    if (typeof row.id !== 'string' || typeof row.name !== 'string') throw new Error('Invalid record in backup.');
    await txn.runAsync(
      `INSERT INTO folders (
         id, created_at, updated_at, deleted_at,
         name, parent_folder_id, sort_order, color_token
       ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.name,
      numOrDefault(row.sort_order, 0),
      strOrNull(row.color_token)
    );
  }

  for (const row of folderRows) {
    if (
      typeof row.id === 'string' &&
      typeof row.parent_folder_id === 'string'
    ) {
      await txn.runAsync(
        'UPDATE folders SET parent_folder_id = ? WHERE id = ?;',
        row.parent_folder_id,
        row.id
      );
    }
  }

  for (const row of asRowArray(tables.folder_memberships)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.folder_id !== 'string' ||
      typeof row.target_type !== 'string' ||
      typeof row.target_id !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT OR IGNORE INTO folder_memberships (
         id, folder_id, target_type, target_id, sort_order, created_at
       ) VALUES (?, ?, ?, ?, ?, ?);`,
      row.id,
      row.folder_id,
      row.target_type,
      row.target_id,
      numOrDefault(row.sort_order, 0),
      numOrDefault(row.created_at, now)
    );
  }

  // 8. Restore record_links.
  for (const row of asRowArray(tables.record_links)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.source_type !== 'string' ||
      typeof row.source_id !== 'string' ||
      typeof row.target_type !== 'string' ||
      typeof row.target_id !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT OR IGNORE INTO record_links (
         id, source_type, source_id, target_type, target_id, relation, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      row.source_type,
      row.source_id,
      row.target_type,
      row.target_id,
      typeof row.relation === 'string' ? row.relation : 'related',
      numOrDefault(row.created_at, now)
    );
  }
  return taskRows;
}
