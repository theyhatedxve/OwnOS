import type { Href } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';

import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { decryptVaultTitle, type VaultItemType } from '../vault/vaultCrypto';

export type FavoriteTargetType =
  | 'task'
  | 'note'
  | 'calendar_event'
  | 'folder'
  | 'vault_item'
  | 'medication';

export type FavoriteItemView = {
  id: string;
  targetType: FavoriteTargetType;
  targetId: string;
  label: string;
  subtitle: string;
  route: Href;
};

async function targetExists(
  db: SQLiteDatabase,
  targetType: FavoriteTargetType,
  targetId: string
): Promise<boolean> {
  const sqlByType: Record<FavoriteTargetType, string> = {
    task: 'SELECT id FROM tasks WHERE id = ? AND deleted_at IS NULL;',
    note: 'SELECT id FROM notes WHERE id = ? AND deleted_at IS NULL;',
    calendar_event:
      'SELECT id FROM calendar_events WHERE id = ? AND deleted_at IS NULL;',
    folder: 'SELECT id FROM folders WHERE id = ? AND deleted_at IS NULL;',
    vault_item:
      'SELECT id FROM vault_items WHERE id = ? AND deleted_at IS NULL;',
    medication:
      'SELECT id FROM medications WHERE id = ? AND deleted_at IS NULL;',
  };
  const row = await db.getFirstAsync<{ id: string }>(
    sqlByType[targetType],
    targetId
  );
  return Boolean(row);
}

// Removes favorite pointers whose target records were deleted.
export async function cleanupOrphanFavorites(): Promise<ActionResult<number>> {
  return runSessionWrite(async (db) => {
    const active = await db.getAllAsync<{
      id: string;
      targetType: FavoriteTargetType;
      targetId: string;
    }>(
      `SELECT id, target_type AS targetType, target_id AS targetId
       FROM favorites
       WHERE deleted_at IS NULL;`
    );

    let removed = 0;
    const now = Date.now();
    for (const fav of active) {
      const exists = await targetExists(db, fav.targetType, fav.targetId);
      if (!exists) {
        await db.runAsync(
          'UPDATE favorites SET deleted_at = ?, updated_at = ? WHERE id = ?;',
          now,
          now,
          fav.id
        );
        removed += 1;
      }
    }

    return ok(removed);
  });
}

export async function toggleFavorite(
  targetType: FavoriteTargetType,
  targetId: string
): Promise<ActionResult<boolean>> {
  return runSessionWrite(async (db) => {
    const existing = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM favorites
       WHERE target_type = ? AND target_id = ? AND deleted_at IS NULL;`,
      targetType,
      targetId
    );

    const now = Date.now();
    if (existing) {
      await db.runAsync(
        'UPDATE favorites SET deleted_at = ?, updated_at = ? WHERE id = ?;',
        now,
        now,
        existing.id
      );
      if (targetType === 'vault_item') {
        await db.runAsync(
          'UPDATE vault_items SET is_favorite = 0, updated_at = ? WHERE id = ?;',
          now,
          targetId
        );
      }
      return ok(false);
    }

    const exists = await targetExists(db, targetType, targetId);
    if (!exists) {
      return fail('Cannot favorite a deleted or missing item.');
    }

    await db.runAsync(
      `INSERT INTO favorites (
         id, created_at, updated_at, target_type, target_id, sort_order
       ) VALUES (?, ?, ?, ?, ?, 0);`,
      createRecordId(),
      now,
      now,
      targetType,
      targetId
    );

    if (targetType === 'vault_item') {
      await db.runAsync(
        'UPDATE vault_items SET is_favorite = 1, updated_at = ? WHERE id = ?;',
        now,
        targetId
      );
    }

    return ok(true);
  });
}

export async function listFavorites(): Promise<ActionResult<FavoriteItemView[]>> {
  await cleanupOrphanFavorites().catch(() => {});

  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  try {
    const rows = await db.getAllAsync<{
      id: string;
      targetType: FavoriteTargetType;
      targetId: string;
    }>(`
      SELECT id, target_type AS targetType, target_id AS targetId
      FROM favorites
      WHERE deleted_at IS NULL
      ORDER BY sort_order ASC, created_at DESC;
    `);

    const items: FavoriteItemView[] = [];

    for (const row of rows) {
      if (row.targetType === 'task') {
        const task = await db.getFirstAsync<{ title: string; status: string }>(
          'SELECT title, status FROM tasks WHERE id = ? AND deleted_at IS NULL;',
          row.targetId
        );
        if (task) {
          items.push({
            id: row.id,
            targetType: row.targetType,
            targetId: row.targetId,
            label: task.title,
            subtitle: `Task · ${task.status}`,
            route: `/tasks/${row.targetId}` as Href,
          });
        }
      } else if (row.targetType === 'note') {
        const note = await db.getFirstAsync<{ title: string }>(
          'SELECT title FROM notes WHERE id = ? AND deleted_at IS NULL;',
          row.targetId
        );
        if (note) {
          items.push({
            id: row.id,
            targetType: row.targetType,
            targetId: row.targetId,
            label: note.title || 'Untitled note',
            subtitle: 'Note',
            route: `/notes/${row.targetId}` as Href,
          });
        }
      } else if (row.targetType === 'calendar_event') {
        const event = await db.getFirstAsync<{ title: string }>(
          'SELECT title FROM calendar_events WHERE id = ? AND deleted_at IS NULL;',
          row.targetId
        );
        if (event) {
          items.push({
            id: row.id,
            targetType: row.targetType,
            targetId: row.targetId,
            label: event.title,
            subtitle: 'Calendar event',
            route: `/calendar/${row.targetId}` as Href,
          });
        }
      } else if (row.targetType === 'folder') {
        const folder = await db.getFirstAsync<{ name: string }>(
          'SELECT name FROM folders WHERE id = ? AND deleted_at IS NULL;',
          row.targetId
        );
        if (folder) {
          items.push({
            id: row.id,
            targetType: row.targetType,
            targetId: row.targetId,
            label: folder.name,
            subtitle: 'Folder',
            route: `/folders/${row.targetId}` as Href,
          });
        }
      } else if (row.targetType === 'medication') {
        const med = await db.getFirstAsync<{ displayName: string }>(
          'SELECT display_name AS displayName FROM medications WHERE id = ? AND deleted_at IS NULL;',
          row.targetId
        );
        if (med) {
          items.push({
            id: row.id,
            targetType: row.targetType,
            targetId: row.targetId,
            label: med.displayName,
            subtitle: 'Medication',
            route: '/medicine',
          });
        }
      } else if (row.targetType === 'vault_item') {
        const vaultRow = await db.getFirstAsync<{
          id: string;
          itemType: VaultItemType;
          titleCiphertext: Uint8Array;
          nonce: Uint8Array;
        }>(
          `SELECT id, item_type AS itemType,
                  title_ciphertext AS titleCiphertext, nonce
           FROM vault_items
           WHERE id = ? AND deleted_at IS NULL;`,
          row.targetId
        );
        if (vaultRow) {
          const title = decryptVaultTitle({
            id: vaultRow.id,
            itemType: vaultRow.itemType,
            titleCiphertext: vaultRow.titleCiphertext,
            combinedNonce: vaultRow.nonce,
          });
          items.push({
            id: row.id,
            targetType: row.targetType,
            targetId: row.targetId,
            label: title.ok ? title.data : 'Encrypted item',
            subtitle: 'Vault · Secret masked',
            route: '/vault',
          });
        }
      }
    }

    return ok(items);
  } catch {
    return fail('Could not load favorites.');
  }
}
