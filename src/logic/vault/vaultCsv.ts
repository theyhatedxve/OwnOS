import { fail, ok, type ActionResult } from '../utils/result';
import {
  createVaultItem,
  listVaultItems,
  revealVaultItemSecret,
} from './vaultRepository';

export const VAULT_CSV_TEMPLATE =
  'title,username,password,url,notes,tags\nExample GitHub,dev@example.com,StrongPass!2026,https://github.com,Personal account,work;dev\n';

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export async function exportVaultToCsv(): Promise<ActionResult<string>> {
  const listRes = await listVaultItems();
  if (!listRes.ok) return listRes;

  const lines: string[] = ['title,username,password,url,notes,tags'];
  for (const item of listRes.data) {
    const detailRes = await revealVaultItemSecret(item.id);
    if (!detailRes.ok) continue;
    const d = detailRes.data;
    lines.push(
      [
        csvEscape(d.title),
        csvEscape(d.payload.username ?? ''),
        csvEscape(d.payload.secret),
        csvEscape(d.payload.url ?? ''),
        csvEscape(d.payload.notes ?? ''),
        csvEscape(d.tags.join(';')),
      ].join(',')
    );
  }

  return ok(`${lines.join('\n')}\n`);
}

export async function importVaultFromCsv(
  csvText: string
): Promise<ActionResult<number>> {
  const rawLines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return fail('Paste at least one CSV row to import.');
  }

  let startIdx = 0;
  const firstLower = rawLines[0].toLowerCase();
  if (firstLower.startsWith('title,') || firstLower.startsWith('"title"')) {
    startIdx = 1;
  }

  let imported = 0;
  for (let i = startIdx; i < rawLines.length; i += 1) {
    const cols = parseCsvLine(rawLines[i]);
    const title = cols[0] ?? '';
    const username = cols[1] ?? '';
    const secret = cols[2] ?? '';
    const url = cols[3] ?? '';
    const notes = cols[4] ?? '';
    const tags = (cols[5] ?? '')
      .split(/[;|]/)
      .map((t) => t.trim())
      .filter(Boolean);

    if (!title || !secret) continue;

    const res = await createVaultItem({
      itemType: 'login',
      title,
      secret,
      username: username || undefined,
      url: url || undefined,
      notes: notes || undefined,
      tags,
      folderId: null,
    });
    if (res.ok) imported += 1;
  }

  if (imported === 0) {
    return fail('No valid rows found. Format: title,username,password,url,notes,tags');
  }

  return ok(imported);
}
