// Read-only summary of today's posted expenses for the mascot chat.

import { getActiveDatabase } from '../database/connection';
import { formatMinorToMoney } from '../finance/moneyMath';
import type { MascotMood } from './mascotTypes';

type TodayExpenseRow = {
  amountMinor: number;
  currencyCode: string;
  memo: string | null;
  merchant: string | null;
  walletName: string;
};

function todayBoundsMs(nowMs = Date.now()) {
  const now = new Date(nowMs);
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  ).getTime();
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  ).getTime();
  return { start, end };
}

export async function summarizeTodayExpenses(): Promise<{
  text: string;
  mood: MascotMood;
}> {
  const db = getActiveDatabase();
  if (!db) {
    return { text: 'Unlock OwnOS first.', mood: 'warning' };
  }

  try {
    const { start, end } = todayBoundsMs();
    const rows = await db.getAllAsync<TodayExpenseRow>(
      `SELECT
         t.amount_minor AS amountMinor,
         t.currency_code AS currencyCode,
         t.memo,
         t.merchant,
         a.name AS walletName
       FROM financial_transactions t
       JOIN financial_accounts a ON a.id = t.account_id
       WHERE t.transaction_type = 'expense'
         AND t.status = 'posted'
         AND t.deleted_at IS NULL
         AND t.occurred_at >= ?
         AND t.occurred_at <= ?
       ORDER BY t.occurred_at DESC, t.id DESC;`,
      start,
      end
    );

    if (rows.length === 0) {
      return { text: 'No expenses logged today.', mood: 'happy' };
    }

    const totals = new Map<string, number>();
    for (const row of rows) {
      totals.set(
        row.currencyCode,
        (totals.get(row.currencyCode) ?? 0) + row.amountMinor
      );
    }

    const totalText = Array.from(totals.entries())
      .map(([code, minor]) => formatMinorToMoney(minor, code))
      .join(' + ');
    const countLabel = rows.length === 1 ? '1 item' : `${rows.length} items`;

    const shown = rows.slice(0, 8).map((row) => {
      const label = row.memo?.trim() || row.merchant?.trim() || 'Expense';
      const amount = formatMinorToMoney(row.amountMinor, row.currencyCode);
      return `• ${label} — ${amount} (${row.walletName})`;
    });
    const extra =
      rows.length > 8 ? `\n• +${rows.length - 8} more` : '';

    return {
      text: `Today's Expenses: ${totalText} (${countLabel})\n${shown.join('\n')}${extra}`,
      mood: 'idle',
    };
  } catch {
    return { text: 'Could not load today’s expenses.', mood: 'warning' };
  }
}
