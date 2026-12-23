import { Alert } from 'react-native';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';

import { MAX_NOTE_BODY_LENGTH, MAX_NOTE_TITLE_LENGTH } from './noteFormat';
export { MAX_NOTE_BODY_LENGTH, MAX_NOTE_TITLE_LENGTH };

export type NoteFormat = 'markdown' | 'plain';

export type NoteRecord = {
  id: string;
  title: string;
  body: string;
  format: NoteFormat;
  isPinned: boolean;
  isFavorite: boolean;
  folderId: string | null;
  folderName: string | null;
  createdAt: number;
  updatedAt: number;
  lastEditedAt: number;
};

type NoteRow = {
  id: string;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  title: string;
  body: string;
  format: NoteFormat;
  is_pinned: number;
  last_edited_at: number;
  is_favorite: number;
  folder_id: string | null;
  folder_name: string | null;
};

export type SaveNoteInput = {
  id: string;
  title: string;
  body: string;
  isPinned: boolean;
};

const NOTE_SELECT_SQL = `
  SELECT
    n.*,
    CASE WHEN EXISTS (
      SELECT 1 FROM favorites fav
      WHERE fav.target_type = 'note' AND fav.target_id = n.id AND fav.deleted_at IS NULL
    ) THEN 1 ELSE 0 END AS is_favorite,
    (SELECT fm.folder_id FROM folder_memberships fm
      JOIN folders f ON f.id = fm.folder_id AND f.deleted_at IS NULL
      WHERE fm.target_type = 'note' AND fm.target_id = n.id
      LIMIT 1) AS folder_id,
    (SELECT f.name FROM folder_memberships fm
      JOIN folders f ON f.id = fm.folder_id AND f.deleted_at IS NULL
      WHERE fm.target_type = 'note' AND fm.target_id = n.id
      LIMIT 1) AS folder_name
  FROM notes n
`;

function mapRowToNote(row: NoteRow): NoteRecord {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    format: row.format === 'plain' ? 'plain' : 'markdown',
    isPinned: row.is_pinned === 1,
    isFavorite: row.is_favorite === 1,
    folderId: row.folder_id ?? null,
    folderName: row.folder_name ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastEditedAt: row.last_edited_at,
  };
}

function escapeLikePattern(query: string): string {
  return query.replace(/[\\%_]/g, '\\$&');
}

export async function listNotes(
  searchQuery: string = ''
): Promise<ActionResult<NoteRecord[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const cleanQuery = searchQuery.trim();

  try {
    if (!cleanQuery) {
      const rows = await db.getAllAsync<NoteRow>(
        `${NOTE_SELECT_SQL}
         WHERE n.deleted_at IS NULL
         ORDER BY n.is_pinned DESC, n.last_edited_at DESC;`
      );
      return ok(rows.map(mapRowToNote));
    }

    const pattern = `%${escapeLikePattern(cleanQuery)}%`;
    const rows = await db.getAllAsync<NoteRow>(
      `${NOTE_SELECT_SQL}
       WHERE n.deleted_at IS NULL
         AND (n.title LIKE ? ESCAPE '\\' OR n.body LIKE ? ESCAPE '\\')
       ORDER BY n.is_pinned DESC, n.last_edited_at DESC;`,
      pattern,
      pattern
    );
    return ok(rows.map(mapRowToNote));
  } catch {
    return fail('Could not load notes.');
  }
}

export async function getNoteById(
  id: string
): Promise<ActionResult<NoteRecord | null>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const row = await db.getFirstAsync<NoteRow>(
      `${NOTE_SELECT_SQL} WHERE n.id = ? AND n.deleted_at IS NULL LIMIT 1;`,
      id
    );
    return ok(row ? mapRowToNote(row) : null);
  } catch {
    return fail('Could not load note.');
  }
}

export async function saveNote(
  input: SaveNoteInput
): Promise<ActionResult<NoteRecord>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const safeTitle = input.title.slice(0, MAX_NOTE_TITLE_LENGTH);
  const safeBody = input.body.slice(0, MAX_NOTE_BODY_LENGTH);
  const pinnedInt = input.isPinned ? 1 : 0;
  const now = Date.now();

  try {
    await db.runAsync(
      `INSERT INTO notes (
         id, created_at, updated_at, deleted_at, title, body, format, is_pinned, last_edited_at
       ) VALUES (?, ?, ?, NULL, ?, ?, 'markdown', ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         updated_at = excluded.updated_at,
         deleted_at = NULL,
         title = excluded.title,
         body = excluded.body,
         is_pinned = excluded.is_pinned,
         last_edited_at = excluded.last_edited_at;`,
      input.id,
      now,
      now,
      safeTitle,
      safeBody,
      pinnedInt,
      now
    );

    const saved = await getNoteById(input.id);
    if (!saved.ok || !saved.data) {
      return fail('Could not read saved note.');
    }
    return ok(saved.data);
  } catch {
    return fail('Could not save note.');
  }
}

export async function duplicateNote(
  sourceId: string
): Promise<ActionResult<NoteRecord>> {
  const existing = await getNoteById(sourceId);
  if (!existing.ok || !existing.data) {
    return fail('Could not find note to duplicate.');
  }

  const copyId = createRecordId();
  const baseTitle = existing.data.title.trim() || 'Untitled note';
  const saved = await saveNote({
    id: copyId,
    title: `${baseTitle} (Copy)`,
    body: existing.data.body,
    isPinned: false,
  });
  if (!saved.ok) return saved;

  if (existing.data.folderId) {
    await moveNoteToFolder(copyId, existing.data.folderId);
    const refreshed = await getNoteById(copyId);
    if (refreshed.ok && refreshed.data) return ok(refreshed.data);
  }

  return saved;
}

export async function moveNoteToFolder(
  noteId: string,
  folderId: string | null
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    await db.runAsync(
      "DELETE FROM folder_memberships WHERE target_type = 'note' AND target_id = ?;",
      noteId
    );
    if (folderId) {
      await db.runAsync(
        `INSERT OR IGNORE INTO folder_memberships (
           id, folder_id, target_type, target_id, created_at
         ) VALUES (?, ?, 'note', ?, ?);`,
        createRecordId(),
        folderId,
        noteId,
        Date.now()
      );
    }
    return ok();
  } catch {
    return fail('Could not move note to folder.');
  }
}

export async function toggleNotePin(
  id: string,
  nextPinned: boolean
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    await db.runAsync(
      'UPDATE notes SET is_pinned = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL;',
      nextPinned ? 1 : 0,
      Date.now(),
      id
    );
    return ok();
  } catch {
    return fail('Could not update pin state.');
  }
}

export async function softDeleteNote(id: string): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const now = Date.now();
  try {
    await db.runAsync(
      'UPDATE notes SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL;',
      now,
      now,
      id
    );
    return ok();
  } catch {
    return fail('Could not delete note.');
  }
}

export function confirmNoteDelete(noteTitle: string, onConfirm: () => void) {
  const label = noteTitle.trim() || 'Untitled note';
  Alert.alert('Delete note?', `Move "${label}" to trash?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}
