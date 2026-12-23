import { fail, ok, type ActionResult } from '../utils/result';
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  decryptVaultPayload,
  decryptVaultTitle,
  encryptVaultRecord,
  type VaultItemType,
  type VaultSecretPayload,
} from '../vault/vaultCrypto';

type RawVaultRow = {
  id: string;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  item_type: VaultItemType;
  title_ciphertext: Uint8Array;
  payload_ciphertext: Uint8Array;
  nonce: Uint8Array;
  is_favorite: number;
};

type ExportedVaultRecord = {
  id: string;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  item_type: VaultItemType;
  title: string;
  payload: VaultSecretPayload;
  is_favorite: number;
};

function asRowArray(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null
  );
}

function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function numOrDefault(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

// Exports Vault records re-packaged for the outer AES-256-GCM backup archive so cross-device restore re-encrypts under the new device's Vault key.
export async function exportVaultAndFavoritesForBackup(
  db: SQLiteDatabase
): Promise<ActionResult<{ vault_items: ExportedVaultRecord[]; favorites: Record<string, unknown>[] }>> {
  const [rawVault, favorites] = await Promise.all([
    db.getAllAsync<RawVaultRow>('SELECT * FROM vault_items;'),
    db.getAllAsync<Record<string, unknown>>('SELECT * FROM favorites;'),
  ]);

  const exportedVault: ExportedVaultRecord[] = [];
  for (const row of rawVault) {
    const title = decryptVaultTitle({
      id: row.id,
      itemType: row.item_type,
      titleCiphertext: row.title_ciphertext,
      combinedNonce: row.nonce,
    });
    const payload = decryptVaultPayload({
      id: row.id,
      itemType: row.item_type,
      payloadCiphertext: row.payload_ciphertext,
      combinedNonce: row.nonce,
    });
    if (!title.ok || !payload.ok) {
      return fail(`Could not read Vault record ${row.id}. Backup cancelled.`);
    }

    exportedVault.push({
      id: row.id,
      created_at: row.created_at,
      updated_at: row.updated_at,
      deleted_at: row.deleted_at,
      item_type: row.item_type,
      title: title.data,
      payload: payload.data,
      is_favorite: row.is_favorite,
    });
  }

  return ok({ vault_items: exportedVault, favorites });
}

export async function clearVaultAndFavoritesInTxn(
  txn: SQLiteDatabase
): Promise<void> {
  await txn.execAsync(`
    DELETE FROM favorites;
    DELETE FROM vault_item_versions;
    DELETE FROM vault_items;
  `);
}

export async function restoreVaultAndFavoritesInTxn(
  txn: SQLiteDatabase,
  tables: Record<string, unknown[]>,
  now: number
): Promise<void> {
  for (const row of asRowArray(tables.vault_items)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.item_type !== 'string' ||
      typeof row.title !== 'string' ||
      typeof row.payload !== 'object' ||
      row.payload === null
    ) {
      throw new Error('Invalid record in backup.');
    }

    const itemType = row.item_type as VaultItemType;
    const payload = row.payload as VaultSecretPayload;
    if (typeof payload.secret !== 'string') throw new Error('Invalid record in backup.');

    const encrypted = await encryptVaultRecord({
      id: row.id,
      itemType,
      title: row.title,
      payload,
    });
    if (!encrypted.ok) {
      throw new Error(encrypted.error);
    }

    await txn.runAsync(
      `INSERT INTO vault_items (
         id, created_at, updated_at, deleted_at, item_type,
         title_ciphertext, payload_ciphertext, nonce, key_version, is_favorite
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      itemType,
      encrypted.data.titleCiphertext,
      encrypted.data.payloadCiphertext,
      encrypted.data.combinedNonce,
      numOrDefault(row.is_favorite, 0) === 1 ? 1 : 0
    );
  }

  for (const row of asRowArray(tables.favorites)) {
    if (
      typeof row.id !== 'string' ||
      typeof row.target_type !== 'string' ||
      typeof row.target_id !== 'string'
    ) {
      throw new Error('Invalid record in backup.');
    }
    await txn.runAsync(
      `INSERT OR IGNORE INTO favorites (
         id, created_at, updated_at, deleted_at,
         target_type, target_id, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      row.id,
      numOrDefault(row.created_at, now),
      numOrDefault(row.updated_at, now),
      numOrNull(row.deleted_at),
      row.target_type,
      row.target_id,
      numOrDefault(row.sort_order, 0)
    );
  }
}
