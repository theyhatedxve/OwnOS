import { FINANCE_EXPORT_TABLES } from './financeBackupRestore';
import { MEDICINE_EXPORT_TABLES } from './medicineBackupRestore';
import { KDF_ALGORITHM } from '../crypto/keyDerivation';
import { fail, ok, type ActionResult } from '../utils/result';

export const BACKUP_FORMAT_VERSION = 1 as const;
export const MIN_BACKUP_PASSPHRASE_LENGTH = 8;
export const MAX_BACKUP_ARCHIVE_BYTES = 20 * 1024 * 1024;
export const MAX_KDF_ITERATIONS = 1_000_000;

export const CORE_EXPORT_TABLES = [
  'app_settings',
  'notes',
  'note_revisions',
  'tasks',
  'task_checklist_items',
  'calendar_events',
  'event_reminders',
  'folders',
  'folder_memberships',
  'record_links',
] as const;

const TABLE_GROUPS = [
  CORE_EXPORT_TABLES,
  FINANCE_EXPORT_TABLES,
  MEDICINE_EXPORT_TABLES,
  ['vault_items', 'favorites'],
];

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export type BackupTableDump = Record<string, unknown[]>;

export type BackupPayload = {
  schemaVersion: number;
  exportedAt: number;
  tables: BackupTableDump;
};

export type BackupArchiveHeader = {
  formatVersion: typeof BACKUP_FORMAT_VERSION;
  schemaVersion: number;
  createdAt: number;
  kdf: typeof KDF_ALGORITHM;
  iterations: number;
};

export type BackupArchiveV1 = BackupArchiveHeader & {
  saltHex: string;
  nonceHex: string;
  ciphertextHex: string;
  payloadSha256: string;
};

export type BackupPreview = {
  formatVersion: number;
  schemaVersion: number;
  exportedAt: number;
  tableCounts: Record<string, number>;
};

function isHexOfLength(value: unknown, exactLength: number): value is string {
  return (
    typeof value === 'string' &&
    value.length === exactLength &&
    /^[0-9a-f]+$/i.test(value)
  );
}

function isValidCiphertextHex(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 32 &&
    value.length % 2 === 0 &&
    /^[0-9a-f]+$/i.test(value)
  );
}

export function isBackupArchiveV1(value: unknown): value is BackupArchiveV1 {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;

  return (
    obj.formatVersion === BACKUP_FORMAT_VERSION &&
    typeof obj.schemaVersion === 'number' &&
    Number.isInteger(obj.schemaVersion) &&
    obj.schemaVersion >= 1 &&
    typeof obj.createdAt === 'number' &&
    Number.isFinite(obj.createdAt) &&
    obj.kdf === KDF_ALGORITHM &&
    typeof obj.iterations === 'number' &&
    Number.isInteger(obj.iterations) &&
    obj.iterations >= 100_000 &&
    obj.iterations <= MAX_KDF_ITERATIONS &&
    isHexOfLength(obj.saltHex, 32) &&
    isHexOfLength(obj.nonceHex, 24) &&
    isValidCiphertextHex(obj.ciphertextHex) &&
    isHexOfLength(obj.payloadSha256, 64)
  );
}

export function validateBackupPayloadStructure(
  payload: BackupPayload
): ActionResult<void> {
  if (typeof payload.tables !== 'object' || payload.tables === null) {
    return fail('Backup archive tables section is malformed.');
  }

  const version = payload.schemaVersion;
  if (!Number.isInteger(version) || version < 1 || version > TABLE_GROUPS.length) {
    return fail('Unsupported backup schema version.');
  }
  const required = new Set<string>(TABLE_GROUPS.slice(0, version).flatMap(group => [...group]));
  for (const table of required) {
    if (!Object.prototype.hasOwnProperty.call(payload.tables, table)) {
      return fail(`Missing backup table: ${table}.`);
    }
  }

  for (const [tableName, rows] of Object.entries(payload.tables)) {
    if (FORBIDDEN_KEYS.has(tableName) || !required.has(tableName)) {
      return fail(`Unsupported table in backup archive: ${tableName}.`);
    }
    if (!Array.isArray(rows)) {
      return fail(`Backup table "${tableName}" is not a valid row list.`);
    }
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        return fail(`Invalid row in backup table: ${tableName}.`);
      }
      const hasKey = tableName === 'app_settings'
        ? 'key' in row && typeof row.key === 'string'
        : 'id' in row && typeof row.id === 'string';
      if (!hasKey) {
        return fail(`Invalid row in backup table: ${tableName}.`);
      }
    }
  }

  return ok();
}
