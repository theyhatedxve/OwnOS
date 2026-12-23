import { getActiveDatabase } from '../database/connection';
import { runInTransaction } from '../database/transactions';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import {
  DEFAULT_FOLDER_COLOR,
  MAX_FOLDER_NAME_LENGTH,
  decodeFolderColorToken,
  encodeFolderColorToken,
  normalizeLinkEndpoints,
  wouldCreateFolderCycle,
  type FolderItemRecord,
  type FolderScope,
  type FolderSummary,
  type LinkedRecordItem,
  type OrganizableRecordType,
  type PickableRecord,
} from './folderLogic';

type FolderRow = {
  id: string;
  name: string;
  parent_folder_id: string | null;
  parent_folder_name: string | null;
  color_token: string | null;
  is_favorite: number;
  item_count: number;
  child_folder_count: number;
  created_at: number;
  updated_at: number;
};

type FolderItemRow = {
  membership_id: string;
  target_type: OrganizableRecordType;
  target_id: string;
  title: string;
};

type PickableRow = {
  target_type: OrganizableRecordType;
  target_id: string;
  title: string;
};

type LinkedRow = {
  link_id: string;
  target_type: OrganizableRecordType;
  target_id: string;
  title: string;
  relation: string;
};

const FOLDER_SELECT_SQL = `
  SELECT
    f.id,
    f.name,
    f.parent_folder_id,
    pf.name AS parent_folder_name,
    f.color_token,
    EXISTS(
      SELECT 1 FROM favorites fav
      WHERE fav.target_type = 'folder' AND fav.target_id = f.id AND fav.deleted_at IS NULL
    ) AS is_favorite,
    f.created_at,
    f.updated_at,
    (SELECT COUNT(*) FROM folders cf
     WHERE cf.parent_folder_id = f.id AND cf.deleted_at IS NULL) AS child_folder_count,
    (
      (SELECT COUNT(*) FROM folder_memberships m
       JOIN notes n ON m.target_type = 'note' AND m.target_id = n.id
       WHERE m.folder_id = f.id AND n.deleted_at IS NULL)
      +
      (SELECT COUNT(*) FROM folder_memberships m
       JOIN tasks t ON m.target_type = 'task' AND m.target_id = t.id
       WHERE m.folder_id = f.id AND t.deleted_at IS NULL AND t.status != 'archived')
      +
      (SELECT COUNT(*) FROM folder_memberships m
       JOIN calendar_events e ON m.target_type = 'calendar_event' AND m.target_id = e.id
       WHERE m.folder_id = f.id AND e.deleted_at IS NULL)
    ) AS item_count
  FROM folders f
  LEFT JOIN folders pf ON f.parent_folder_id = pf.id AND pf.deleted_at IS NULL
`;

function mapRowToFolder(row: FolderRow): FolderSummary {
  const decoded = decodeFolderColorToken(row.color_token);
  return {
    id: row.id,
    name: row.name,
    parentFolderId: row.parent_folder_id,
    parentFolderName: row.parent_folder_name,
    scope: decoded.scope,
    colorHex: decoded.colorHex,
    isFavorite: Boolean(row.is_favorite),
    itemCount: Number(row.item_count) || 0,
    childFolderCount: Number(row.child_folder_count) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listFolders(): Promise<ActionResult<FolderSummary[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const rows = await db.getAllAsync<FolderRow>(
      `${FOLDER_SELECT_SQL}
       WHERE f.deleted_at IS NULL
       ORDER BY f.name COLLATE NOCASE ASC;`
    );
    return ok(rows.map(mapRowToFolder));
  } catch {
    return fail('Could not load folders.');
  }
}

export async function getFolderById(
  id: string
): Promise<ActionResult<FolderSummary | null>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const row = await db.getFirstAsync<FolderRow>(
      `${FOLDER_SELECT_SQL}
       WHERE f.id = ? AND f.deleted_at IS NULL
       LIMIT 1;`,
      id
    );
    return ok(row ? mapRowToFolder(row) : null);
  } catch {
    return fail('Could not load folder.');
  }
}

export async function saveFolder(input: {
  id: string;
  name: string;
  parentFolderId: string | null;
  scope?: FolderScope;
  colorHex?: string;
}): Promise<ActionResult<string>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const cleanName = input.name.trim().slice(0, MAX_FOLDER_NAME_LENGTH);
  if (!cleanName) {
    return fail('Folder name cannot be empty.');
  }

  const allFoldersResult = await listFolders();
  if (!allFoldersResult.ok) return allFoldersResult;

  if (
    wouldCreateFolderCycle(
      input.id,
      input.parentFolderId,
      allFoldersResult.data
    )
  ) {
    return fail('Cannot move a folder inside itself or its subfolder.');
  }

  const existing = allFoldersResult.data.find((f) => f.id === input.id);
  const scope = input.scope ?? existing?.scope ?? 'notes';
  const colorHex =
    input.colorHex ?? existing?.colorHex ?? DEFAULT_FOLDER_COLOR;
  const colorToken = encodeFolderColorToken(scope, colorHex);
  const now = Date.now();

  try {
    await db.runAsync(
      `INSERT INTO folders (
         id, created_at, updated_at, deleted_at,
         name, parent_folder_id, sort_order, color_token
       ) VALUES (?, ?, ?, NULL, ?, ?, 0, ?)
       ON CONFLICT(id) DO UPDATE SET
         updated_at = excluded.updated_at,
         deleted_at = NULL,
         name = excluded.name,
         parent_folder_id = excluded.parent_folder_id,
         color_token = excluded.color_token;`,
      input.id,
      now,
      now,
      cleanName,
      input.parentFolderId,
      colorToken
    );
    return ok(input.id);
  } catch {
    return fail('Could not save folder.');
  }
}

export async function renameFolder(
  id: string,
  name: string
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');
  const cleanName = name.trim().slice(0, MAX_FOLDER_NAME_LENGTH);
  if (!cleanName) return fail('Folder name cannot be empty.');

  try {
    await db.runAsync(
      'UPDATE folders SET name = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL;',
      cleanName,
      Date.now(),
      id
    );
    return ok();
  } catch {
    return fail('Could not rename folder.');
  }
}

export async function updateFolderColor(
  id: string,
  scope: FolderScope,
  colorHex: string
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    await db.runAsync(
      'UPDATE folders SET color_token = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL;',
      encodeFolderColorToken(scope, colorHex),
      Date.now(),
      id
    );
    return ok();
  } catch {
    return fail('Could not update folder color.');
  }
}

// Soft-delete the folder, reparent subfolders up one level, and keep all member records intact.
export async function softDeleteFolder(id: string): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const now = Date.now();

  return runInTransaction(db, async (txn) => {
    const existing = await txn.getFirstAsync<{ parent_folder_id: string | null }>(
      'SELECT parent_folder_id FROM folders WHERE id = ? AND deleted_at IS NULL LIMIT 1;',
      id
    );

    const nextParentId = existing ? existing.parent_folder_id : null;

    await txn.runAsync(
      `UPDATE folders
       SET parent_folder_id = ?, updated_at = ?
       WHERE parent_folder_id = ? AND deleted_at IS NULL;`,
      nextParentId,
      now,
      id
    );

    await txn.runAsync(
      'DELETE FROM folder_memberships WHERE folder_id = ?;',
      id
    );

    await txn.runAsync(
      'UPDATE folders SET deleted_at = ?, updated_at = ?, parent_folder_id = NULL WHERE id = ?;',
      now,
      now,
      id
    );
  });
}

export async function listFolderItems(
  folderId: string
): Promise<ActionResult<FolderItemRecord[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const rows = await db.getAllAsync<FolderItemRow>(
      `SELECT
         m.id AS membership_id,
         'note' AS target_type,
         n.id AS target_id,
         COALESCE(NULLIF(trim(n.title), ''), 'Untitled note') AS title
       FROM folder_memberships m
       JOIN notes n ON m.target_type = 'note' AND m.target_id = n.id
       WHERE m.folder_id = ? AND n.deleted_at IS NULL

       UNION ALL

       SELECT
         m.id AS membership_id,
         'task' AS target_type,
         t.id AS target_id,
         t.title AS title
       FROM folder_memberships m
       JOIN tasks t ON m.target_type = 'task' AND m.target_id = t.id
       WHERE m.folder_id = ? AND t.deleted_at IS NULL AND t.status != 'archived'

       UNION ALL

       SELECT
         m.id AS membership_id,
         'calendar_event' AS target_type,
         e.id AS target_id,
         e.title AS title
       FROM folder_memberships m
       JOIN calendar_events e ON m.target_type = 'calendar_event' AND m.target_id = e.id
       WHERE m.folder_id = ? AND e.deleted_at IS NULL;`,
      folderId,
      folderId,
      folderId
    );

    return ok(
      rows.map((row) => ({
        membershipId: row.membership_id,
        targetType: row.target_type,
        targetId: row.target_id,
        title: row.title,
      }))
    );
  } catch {
    return fail('Could not load folder contents.');
  }
}

export async function addRecordToFolder(
  folderId: string,
  targetType: OrganizableRecordType,
  targetId: string
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    await db.runAsync(
      `INSERT OR IGNORE INTO folder_memberships (
         id, folder_id, target_type, target_id, sort_order, created_at
       ) VALUES (?, ?, ?, ?, 0, ?);`,
      createRecordId(),
      folderId,
      targetType,
      targetId,
      Date.now()
    );
    return ok();
  } catch {
    return fail('Could not add item to folder.');
  }
}

export async function removeRecordFromFolder(
  folderId: string,
  targetType: OrganizableRecordType,
  targetId: string
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    await db.runAsync(
      'DELETE FROM folder_memberships WHERE folder_id = ? AND target_type = ? AND target_id = ?;',
      folderId,
      targetType,
      targetId
    );
    return ok();
  } catch {
    return fail('Could not remove item from folder.');
  }
}

export async function listRecordFolderIds(
  targetType: OrganizableRecordType,
  targetId: string
): Promise<ActionResult<string[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const rows = await db.getAllAsync<{ folder_id: string }>(
      `SELECT m.folder_id
       FROM folder_memberships m
       JOIN folders f ON m.folder_id = f.id
       WHERE m.target_type = ? AND m.target_id = ? AND f.deleted_at IS NULL;`,
      targetType,
      targetId
    );
    return ok(rows.map((row) => row.folder_id));
  } catch {
    return fail('Could not load assigned folders.');
  }
}

export async function listPickableRecords(): Promise<
  ActionResult<PickableRecord[]>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const rows = await db.getAllAsync<PickableRow>(
      `SELECT
         'note' AS target_type,
         id AS target_id,
         COALESCE(NULLIF(trim(title), ''), 'Untitled note') AS title
       FROM notes
       WHERE deleted_at IS NULL

       UNION ALL

       SELECT
         'task' AS target_type,
         id AS target_id,
         title
       FROM tasks
       WHERE deleted_at IS NULL AND status != 'archived'

       UNION ALL

       SELECT
         'calendar_event' AS target_type,
         id AS target_id,
         title
       FROM calendar_events
       WHERE deleted_at IS NULL;`
    );

    return ok(
      rows.map((row) => ({
        targetType: row.target_type,
        targetId: row.target_id,
        title: row.title,
      }))
    );
  } catch {
    return fail('Could not load available items.');
  }
}

export async function listLinkedRecords(
  recordType: OrganizableRecordType,
  recordId: string
): Promise<ActionResult<LinkedRecordItem[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const rows = await db.getAllAsync<LinkedRow>(
      `WITH raw_links AS (
         SELECT id AS link_id, target_type AS other_type, target_id AS other_id, relation
         FROM record_links
         WHERE source_type = ? AND source_id = ?
         UNION ALL
         SELECT id AS link_id, source_type AS other_type, source_id AS other_id, relation
         FROM record_links
         WHERE target_type = ? AND target_id = ?
       )
       SELECT
         r.link_id,
         'note' AS target_type,
         n.id AS target_id,
         COALESCE(NULLIF(trim(n.title), ''), 'Untitled note') AS title,
         r.relation
       FROM raw_links r
       JOIN notes n ON r.other_type = 'note' AND r.other_id = n.id
       WHERE n.deleted_at IS NULL

       UNION ALL

       SELECT
         r.link_id,
         'task' AS target_type,
         t.id AS target_id,
         t.title AS title,
         r.relation
       FROM raw_links r
       JOIN tasks t ON r.other_type = 'task' AND r.other_id = t.id
       WHERE t.deleted_at IS NULL AND t.status != 'archived'

       UNION ALL

       SELECT
         r.link_id,
         'calendar_event' AS target_type,
         e.id AS target_id,
         e.title AS title,
         r.relation
       FROM raw_links r
       JOIN calendar_events e ON r.other_type = 'calendar_event' AND r.other_id = e.id
       WHERE e.deleted_at IS NULL;`,
      recordType,
      recordId,
      recordType,
      recordId
    );

    return ok(
      rows.map((row) => ({
        linkId: row.link_id,
        targetType: row.target_type,
        targetId: row.target_id,
        title: row.title,
        relation: row.relation,
      }))
    );
  } catch {
    return fail('Could not load linked records.');
  }
}

export async function createRecordLink(
  aType: OrganizableRecordType,
  aId: string,
  bType: OrganizableRecordType,
  bId: string,
  relation: string = 'related'
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  if (aType === bType && aId === bId) {
    return fail('Cannot link an item to itself.');
  }

  const normalized = normalizeLinkEndpoints(aType, aId, bType, bId);

  try {
    await db.runAsync(
      `INSERT OR IGNORE INTO record_links (
         id, source_type, source_id, target_type, target_id, relation, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      createRecordId(),
      normalized.sourceType,
      normalized.sourceId,
      normalized.targetType,
      normalized.targetId,
      relation,
      Date.now()
    );
    return ok();
  } catch {
    return fail('Could not link items.');
  }
}

export async function deleteRecordLink(
  linkId: string
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    await db.runAsync('DELETE FROM record_links WHERE id = ?;', linkId);
    return ok();
  } catch {
    return fail('Could not remove link.');
  }
}

export async function listTopLevelUnfiledItems(): Promise<
  ActionResult<PickableRecord[]>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const rows = await db.getAllAsync<PickableRow>(
      `SELECT target_type, target_id, title FROM (
         SELECT 'note' AS target_type, n.id AS target_id,
           CASE WHEN TRIM(n.title) = '' THEN 'Untitled note' ELSE n.title END AS title,
           n.updated_at AS sort_at
         FROM notes n
         WHERE n.deleted_at IS NULL
           AND NOT EXISTS (
             SELECT 1 FROM folder_memberships m
             JOIN folders f ON f.id = m.folder_id AND f.deleted_at IS NULL
             WHERE m.target_type = 'note' AND m.target_id = n.id
           )
         UNION ALL
         SELECT 'task' AS target_type, t.id AS target_id, t.title AS title,
           t.updated_at AS sort_at
         FROM tasks t
         WHERE t.deleted_at IS NULL AND t.status != 'archived'
           AND NOT EXISTS (
             SELECT 1 FROM folder_memberships m
             JOIN folders f ON f.id = m.folder_id AND f.deleted_at IS NULL
             WHERE m.target_type = 'task' AND m.target_id = t.id
           )
         UNION ALL
         SELECT 'calendar_event' AS target_type, e.id AS target_id, e.title AS title,
           e.updated_at AS sort_at
         FROM calendar_events e
         WHERE e.deleted_at IS NULL
           AND NOT EXISTS (
             SELECT 1 FROM folder_memberships m
             JOIN folders f ON f.id = m.folder_id AND f.deleted_at IS NULL
             WHERE m.target_type = 'calendar_event' AND m.target_id = e.id
           )
       )
       ORDER BY sort_at DESC
       LIMIT 10;`
    );

    return ok(
      rows.map((row) => ({
        targetType: row.target_type,
        targetId: row.target_id,
        title: row.title,
      }))
    );
  } catch {
    return fail('Could not load top-level items.');
  }
}
