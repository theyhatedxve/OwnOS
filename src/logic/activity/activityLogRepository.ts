import type { AppIconName } from '../../components/AppIcon';
import { runSessionWrite } from '../auth/authService';
import { getActiveDatabase } from '../database/connection';
import { formatMinorToMoney } from '../finance/moneyMath';
import { decodeFolderColorToken } from '../folders/folderLogic';
import { fail, ok, type ActionResult } from '../utils/result';
import { decryptVaultTitle, type VaultItemType } from '../vault/vaultCrypto';

const CLEARED_AT_KEY = 'activity_log_cleared_at';

export type ActivityCategory =
  | 'all'
  | 'security'
  | 'vault'
  | 'folders'
  | 'notes'
  | 'tasks'
  | 'finance'
  | 'backup';

export type ActivityActionKind =
  | 'created'
  | 'updated'
  | 'deleted'
  | 'imported'
  | 'backup'
  | 'reset'
  | 'security';

export type ActivityLogEntry = {
  id: string;
  title: string;
  detail: string;
  timestampMs: number;
  icon: AppIconName;
  category: Exclude<ActivityCategory, 'all'>;
  action: ActivityActionKind;
};

function mapAuthEvent(
  eventType: string,
  result: string
): { title: string; detail: string; icon: AppIconName; action: ActivityActionKind } {
  const lower = eventType.toLowerCase();
  if (lower.includes('unlock')) {
    return {
      title: result === 'succeeded' ? 'Vault unlocked' : 'Unlock attempt',
      detail:
        result === 'succeeded'
          ? 'Master password verified'
          : 'Failed unlock attempt',
      icon: 'lock',
      action: 'security',
    };
  }
  if (lower.includes('lock')) {
    return {
      title: 'Vault locked',
      detail: 'Manual or idle lock',
      icon: 'lock',
      action: 'security',
    };
  }
  if (lower.includes('reset') || lower.includes('wipe')) {
    return {
      title: 'Vault reset',
      detail: 'Local vault data was reset',
      icon: 'shield-check',
      action: 'reset',
    };
  }
  if (lower.includes('recovery') || lower.includes('password')) {
    return {
      title: 'Security credentials updated',
      detail: 'Master password or recovery settings changed',
      icon: 'shield-check',
      action: 'updated',
    };
  }
  return {
    title: 'Security event',
    detail: eventType.replace(/_/g, ' '),
    icon: 'shield-check',
    action: 'security',
  };
}

export async function listActivityLog(
  limit = 120
): Promise<ActionResult<ActivityLogEntry[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const clearedRow = await db.getFirstAsync<{ value_json: string }>(
      'SELECT value_json FROM app_settings WHERE key = ? LIMIT 1;',
      CLEARED_AT_KEY
    );
    let clearedAt = 0;
    if (clearedRow?.value_json) {
      const parsed = Number(JSON.parse(clearedRow.value_json));
      if (Number.isFinite(parsed) && parsed > 0) clearedAt = parsed;
    }

    const entries: ActivityLogEntry[] = [];

    // 1. Auth & security events
    const authRows = await db.getAllAsync<{
      id: string;
      event_type: string;
      occurred_at: number;
      result: string;
    }>(
      `SELECT id, event_type, occurred_at, result
       FROM auth_security_events
       WHERE occurred_at > ?
       ORDER BY occurred_at DESC
       LIMIT 40;`,
      clearedAt
    );
    for (const row of authRows) {
      const mapped = mapAuthEvent(row.event_type, row.result);
      entries.push({
        id: `auth_${row.id}`,
        title: mapped.title,
        detail: mapped.detail,
        timestampMs: row.occurred_at,
        icon: mapped.icon,
        category: 'security',
        action: mapped.action,
      });
    }

    // 2. Backup history
    const backupRows = await db.getAllAsync<{
      id: string;
      display_name: string;
      result: string;
      created_at: number;
      completed_at: number | null;
    }>(
      `SELECT id, display_name, result, created_at, completed_at
       FROM backup_history
       WHERE COALESCE(completed_at, created_at) > ?
       ORDER BY COALESCE(completed_at, created_at) DESC
       LIMIT 20;`,
      clearedAt
    );
    for (const row of backupRows) {
      entries.push({
        id: `bkp_${row.id}`,
        title:
          row.result === 'succeeded' ? 'Backup created' : `Backup ${row.result}`,
        detail: row.display_name,
        timestampMs: row.completed_at ?? row.created_at,
        icon: 'download',
        category: 'backup',
        action: 'backup',
      });
    }

    // 3. Restore / Import history
    const restoreRows = await db.getAllAsync<{
      id: string;
      result: string;
      created_at: number;
      restored_at: number | null;
    }>(
      `SELECT id, result, created_at, restored_at
       FROM restore_history
       WHERE COALESCE(restored_at, created_at) > ?
       ORDER BY COALESCE(restored_at, created_at) DESC
       LIMIT 20;`,
      clearedAt
    );
    for (const row of restoreRows) {
      entries.push({
        id: `rst_${row.id}`,
        title:
          row.result === 'succeeded'
            ? 'Backup imported'
            : `Import ${row.result}`,
        detail: 'Encrypted backup restore',
        timestampMs: row.restored_at ?? row.created_at,
        icon: 'refresh-cw',
        category: 'backup',
        action: 'imported',
      });
    }

    // 4. Folders (created / updated / deleted)
    const folderRows = await db.getAllAsync<{
      id: string;
      name: string;
      color_token: string | null;
      created_at: number;
      updated_at: number;
      deleted_at: number | null;
    }>(
      `SELECT id, name, color_token, created_at, updated_at, deleted_at
       FROM folders
       WHERE COALESCE(deleted_at, updated_at, created_at) > ?
       ORDER BY COALESCE(deleted_at, updated_at, created_at) DESC
       LIMIT 30;`,
      clearedAt
    );
    for (const row of folderRows) {
      const { scope } = decodeFolderColorToken(row.color_token);
      const prefix =
        scope === 'passwords' ? 'Credential Folder' : 'Note Folder';
      const ts = row.deleted_at ?? row.updated_at ?? row.created_at;
      const action: ActivityActionKind = row.deleted_at
        ? 'deleted'
        : row.updated_at - row.created_at > 2000
          ? 'updated'
          : 'created';
      entries.push({
        id: `fld_${row.id}_${ts}`,
        title: `${prefix} ${action}`,
        detail: row.name,
        timestampMs: ts,
        icon: 'folders',
        category: 'folders',
        action,
      });
    }

    // 5. Tasks (created / updated / deleted)
    const taskRows = await db.getAllAsync<{
      id: string;
      title: string;
      created_at: number;
      updated_at: number;
      deleted_at: number | null;
    }>(
      `SELECT id, title, created_at, updated_at, deleted_at
       FROM tasks
       WHERE COALESCE(deleted_at, updated_at, created_at) > ?
       ORDER BY COALESCE(deleted_at, updated_at, created_at) DESC
       LIMIT 30;`,
      clearedAt
    );
    for (const row of taskRows) {
      const ts = row.deleted_at ?? row.updated_at ?? row.created_at;
      const action: ActivityActionKind = row.deleted_at
        ? 'deleted'
        : row.updated_at - row.created_at > 2000
          ? 'updated'
          : 'created';
      entries.push({
        id: `tsk_${row.id}_${ts}`,
        title: `Task ${action}`,
        detail: row.title,
        timestampMs: ts,
        icon: 'tasks',
        category: 'tasks',
        action,
      });
    }

    // 6. Notes (created / updated / deleted)
    const noteRows = await db.getAllAsync<{
      id: string;
      title: string;
      created_at: number;
      updated_at: number;
      deleted_at: number | null;
    }>(
      `SELECT id, title, created_at, updated_at, deleted_at
       FROM notes
       WHERE COALESCE(deleted_at, updated_at, created_at) > ?
       ORDER BY COALESCE(deleted_at, updated_at, created_at) DESC
       LIMIT 30;`,
      clearedAt
    );
    for (const row of noteRows) {
      const ts = row.deleted_at ?? row.updated_at ?? row.created_at;
      const action: ActivityActionKind = row.deleted_at
        ? 'deleted'
        : row.updated_at - row.created_at > 2000
          ? 'updated'
          : 'created';
      entries.push({
        id: `nte_${row.id}_${ts}`,
        title: `Note ${action}`,
        detail: row.title?.trim() || 'Untitled note',
        timestampMs: ts,
        icon: 'notes',
        category: 'notes',
        action,
      });
    }

    // 7. Vault credentials (created / updated / deleted)
    const vaultRows = await db.getAllAsync<{
      id: string;
      item_type: VaultItemType;
      title_ciphertext: Uint8Array;
      nonce: Uint8Array;
      created_at: number;
      updated_at: number;
      deleted_at: number | null;
    }>(
      `SELECT id, item_type, title_ciphertext, nonce, created_at, updated_at, deleted_at
       FROM vault_items
       WHERE COALESCE(deleted_at, updated_at, created_at) > ?
       ORDER BY COALESCE(deleted_at, updated_at, created_at) DESC
       LIMIT 30;`,
      clearedAt
    );
    for (const row of vaultRows) {
      const ts = row.deleted_at ?? row.updated_at ?? row.created_at;
      const action: ActivityActionKind = row.deleted_at
        ? 'deleted'
        : row.updated_at - row.created_at > 2000
          ? 'updated'
          : 'created';
      const decrypted = decryptVaultTitle({
        id: row.id,
        itemType: row.item_type,
        titleCiphertext: row.title_ciphertext,
        combinedNonce: row.nonce,
      });
      entries.push({
        id: `vlt_${row.id}_${ts}`,
        title: `Credential ${action}`,
        detail: decrypted.ok ? decrypted.data : 'Encrypted item',
        timestampMs: ts,
        icon: 'key-round',
        category: 'vault',
        action,
      });
    }

    // 8. Income & Expenses (created / updated / deleted)
    const txRows = await db.getAllAsync<{
      id: string;
      transaction_type: string;
      merchant: string | null;
      amount_minor: number;
      currency_code: string;
      created_at: number;
      updated_at: number;
      deleted_at: number | null;
    }>(
      `SELECT id, transaction_type, merchant, amount_minor, currency_code,
              created_at, updated_at, deleted_at
       FROM financial_transactions
       WHERE COALESCE(deleted_at, updated_at, created_at) > ?
       ORDER BY COALESCE(deleted_at, updated_at, created_at) DESC
       LIMIT 30;`,
      clearedAt
    );
    for (const row of txRows) {
      const ts = row.deleted_at ?? row.updated_at ?? row.created_at;
      const action: ActivityActionKind = row.deleted_at
        ? 'deleted'
        : row.updated_at - row.created_at > 2000
          ? 'updated'
          : 'created';
      const kindLabel =
        row.transaction_type === 'income'
          ? 'Income'
          : row.transaction_type === 'expense'
            ? 'Expense'
            : 'Transaction';
      const amountStr = formatMinorToMoney(row.amount_minor, row.currency_code);
      entries.push({
        id: `fin_${row.id}_${ts}`,
        title: `${kindLabel} ${action}`,
        detail: row.merchant ? `${row.merchant} · ${amountStr}` : amountStr,
        timestampMs: ts,
        icon: row.transaction_type === 'expense' ? 'trending-down' : 'trending-up',
        category: 'finance',
        action,
      });
    }

    entries.sort((a, b) => b.timestampMs - a.timestampMs);
    return ok(entries.slice(0, limit));
  } catch {
    return fail('Could not load activity log.');
  }
}

export async function clearActivityLog(): Promise<ActionResult<void>> {
  return runSessionWrite(async (db) => {
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO app_settings (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_at = excluded.updated_at;`,
      CLEARED_AT_KEY,
      JSON.stringify(now),
      now
    );
    return ok();
  });
}
