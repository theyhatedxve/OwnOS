// Concise read-only status queries for wallets, tasks, medicine, and budgets.

import { loadBudget } from '../finance/budgetRepository';
import { listAccountBalances } from '../finance/financeCatalog';
import { DEFAULT_CURRENCY_CODE, formatMinorToMoney } from '../finance/moneyMath';
import { listTodayDoseOccurrences } from '../medicine/doseRepository';
import { listTasks } from '../tasks/taskRepository';
import { findEntityInSentence, formatShortDue } from './mascotMatch';
import type { MascotMood } from './mascotTypes';

type QueryReply = { text: string; mood: MascotMood };

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export async function queryWalletBalances(raw: string): Promise<QueryReply> {
  const res = await listAccountBalances(false);
  if (!res.ok) return { text: res.error, mood: 'warning' };
  if (res.data.length === 0) {
    return { text: 'No active wallets yet.', mood: 'warning' };
  }

  const matched = findEntityInSentence(raw, res.data);
  if (matched) {
    return {
      text: `${matched.name}: ${formatMinorToMoney(matched.balanceMinor, matched.currencyCode)}`,
      mood: 'idle',
    };
  }

  const totals = new Map<string, number>();
  for (const w of res.data) {
    totals.set(w.currencyCode, (totals.get(w.currencyCode) ?? 0) + w.balanceMinor);
  }
  const totalText = Array.from(totals.entries())
    .map(([code, minor]) => formatMinorToMoney(minor, code))
    .join(' + ');
  const lines = res.data.slice(0, 8).map(
    (w) => `• ${w.name}: ${formatMinorToMoney(w.balanceMinor, w.currencyCode)}`
  );
  const extra = res.data.length > 8 ? `\n• +${res.data.length - 8} more` : '';
  return {
    text: `Total Balance: ${totalText}\n${lines.join('\n')}${extra}`,
    mood: 'idle',
  };
}

export async function queryOpenTasks(): Promise<QueryReply> {
  const res = await listTasks();
  if (!res.ok) return { text: res.error, mood: 'warning' };

  const open = res.data.filter((t) => t.status !== 'done');
  if (open.length === 0) {
    return { text: 'No pending tasks. You are all caught up.', mood: 'happy' };
  }

  const lines = open.slice(0, 6).map((t) => {
    const due = t.dueAt ? ` (${formatShortDue(t.dueAt)})` : '';
    return `• ${t.title}${due}`;
  });
  const extra = open.length > 6 ? `\n• +${open.length - 6} more` : '';
  return {
    text: `Pending Tasks (${open.length}):\n${lines.join('\n')}${extra}`,
    mood: 'idle',
  };
}

export async function queryTodayMeds(): Promise<QueryReply> {
  const res = await listTodayDoseOccurrences();
  if (!res.ok) return { text: res.error, mood: 'warning' };
  if (res.data.length === 0) {
    return { text: 'No medicine doses scheduled today.', mood: 'idle' };
  }

  const remaining = res.data.filter((d) => d.status === 'scheduled');
  const lines = res.data.slice(0, 6).map((d) => {
    const time = new Date(d.scheduledAt).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `• ${d.medicationName} (${time}) — ${d.status}`;
  });
  const header =
    remaining.length === 0
      ? 'All doses done for today.'
      : `Today's Medicine (${remaining.length} left):`;
  return {
    text: `${header}\n${lines.join('\n')}`,
    mood: remaining.length === 0 ? 'happy' : 'idle',
  };
}

export async function queryBudgetStatus(): Promise<QueryReply> {
  const walletsRes = await listAccountBalances(false);
  const currencyCode =
    walletsRes.ok && walletsRes.data[0]
      ? walletsRes.data[0].currencyCode
      : DEFAULT_CURRENCY_CODE;
  const res = await loadBudget(currentMonthKey(), currencyCode);
  if (!res.ok) return { text: res.error, mood: 'warning' };
  if (!res.data.period) {
    return { text: 'No open budget for this month yet.', mood: 'warning' };
  }

  const available = formatMinorToMoney(res.data.availableMinor, currencyCode);
  const envLines = res.data.envelopes.slice(0, 6).map(
    (e) =>
      `• ${e.name}: ${formatMinorToMoney(e.remainingMinor, currencyCode)} left`
  );
  const extra =
    res.data.envelopes.length > 6
      ? `\n• +${res.data.envelopes.length - 6} more`
      : '';
  const body = envLines.length > 0 ? `\n${envLines.join('\n')}${extra}` : '';
  return {
    text: `Budget (${res.data.selection.month})\nAvailable to allocate: ${available}${body}`,
    mood: 'idle',
  };
}
