import type { Migration } from './schema';

export const vaultAndFavoritesMigration: Migration = {
  version: 4,
  name: '0004_create_vault_and_favorites_tables',
  sql: `
    CREATE TABLE IF NOT EXISTS vault_items (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      item_type TEXT NOT NULL CHECK (item_type IN ('login', 'secure_note', 'card', 'other')),
      title_ciphertext BLOB NOT NULL,
      payload_ciphertext BLOB NOT NULL,
      nonce BLOB NOT NULL,
      key_version INTEGER NOT NULL DEFAULT 1,
      is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS vault_item_versions (
      id TEXT PRIMARY KEY NOT NULL,
      vault_item_id TEXT NOT NULL REFERENCES vault_items(id) ON DELETE RESTRICT,
      payload_ciphertext BLOB NOT NULL,
      nonce BLOB NOT NULL,
      key_version INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id TEXT PRIMARY KEY NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      deleted_at INTEGER,
      target_type TEXT NOT NULL CHECK (
        target_type IN ('task', 'note', 'calendar_event', 'folder', 'vault_item', 'medication')
      ),
      target_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_vault_items_type_updated
      ON vault_items(item_type, updated_at DESC) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_vault_versions_item_created
      ON vault_item_versions(vault_item_id, created_at DESC);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_favorites_target_active
      ON favorites(target_type, target_id) WHERE deleted_at IS NULL;
    CREATE INDEX IF NOT EXISTS idx_favorites_sort
      ON favorites(sort_order) WHERE deleted_at IS NULL;
  `,
};
