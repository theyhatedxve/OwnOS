// Read-only affordability advisor backed by wallet balances, budgets, and pending bills.

import { loadBudget } from '../finance/budgetRepository';
import { loadFinanceSummary } from '../finance/financeSummary';
import { listAccountBalances } from '../finance/financeCatalog';
import { formatMinorToMoney } from '../finance/moneyMath';
import { findEntityInSentence } from './mascotMatch';
import type { MascotMood } from './mascotTypes';

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export async function evaluateAffordability(input: {
  amountMinor: number;
  currencyCode: string;
  itemLabel: string;
  walletName?: string;
}): Promise<{ text: string; mood: MascotMood }> {
  const walletsRes = await listAccountBalances(false);
  if (!walletsRes.ok) {
    return { text: walletsRes.error, mood: 'warning' };
  }

  const currencyCode = input.currencyCode;
  const activeWallets = walletsRes.data.filter(
    (w) => w.currencyCode === currencyCode
  );
  if (activeWallets.length === 0) {
    return {
      text: `You have no active ${currencyCode} wallets yet. Add a wallet in Finance first.`,
      mood: 'warning',
    };
  }

  const matchedWallet = input.walletName
    ? findEntityInSentence(input.walletName, activeWallets)
    : undefined;
  const totalBalanceMinor = activeWallets.reduce(
    (sum, wallet) => sum + wallet.balanceMinor,
    0
  );
  const targetBalanceMinor = matchedWallet
    ? matchedWallet.balanceMinor
    : totalBalanceMinor;

  const [budgetRes, summaryRes] = await Promise.all([
    loadBudget(currentMonthKey(), currencyCode),
    loadFinanceSummary(),
  ]);

  const remainingBudgetMinor = budgetRes.ok
    ? budgetRes.data.envelopes.reduce((sum, env) => sum + env.remainingMinor, 0)
    : null;
  const matchedEnvelope =
    budgetRes.ok && input.itemLabel
      ? findEntityInSentence(input.itemLabel, budgetRes.data.envelopes)
      : undefined;
  const pendingBills = summaryRes.ok ? summaryRes.data.pendingBillsCount : 0;

  const targetText = formatMinorToMoney(input.amountMinor, currencyCode);
  const balanceText = formatMinorToMoney(targetBalanceMinor, currencyCode);
  const scopeLabel = matchedWallet ? matchedWallet.name : 'all wallets';
  const itemPart = input.itemLabel ? ` for ${input.itemLabel}` : '';

  const canCoverWallet = targetBalanceMinor >= input.amountMinor;
  const leftAfterMinor = targetBalanceMinor - input.amountMinor;
  const leftAfterText = formatMinorToMoney(leftAfterMinor, currencyCode);

  const lines: string[] = [];
  let mood: MascotMood = 'happy';

  if (!canCoverWallet) {
    const shortText = formatMinorToMoney(
      input.amountMinor - targetBalanceMinor,
      currencyCode
    );
    lines.push(
      `Not yet — ${targetText}${itemPart} exceeds ${scopeLabel} (${balanceText}) by ${shortText}.`
    );
    mood = 'warning';
  } else if (matchedEnvelope && matchedEnvelope.remainingMinor < input.amountMinor) {
    const envLeft = formatMinorToMoney(
      matchedEnvelope.remainingMinor,
      currencyCode
    );
    lines.push(
      `Careful — ${scopeLabel} can cover ${targetText}, leaving ${leftAfterText}, but your ${matchedEnvelope.name} budget only has ${envLeft} left.`
    );
    mood = 'warning';
  } else {
    lines.push(
      `Yes, you can afford ${targetText}${itemPart}. ${scopeLabel} has ${balanceText} (${leftAfterText} left after).`
    );
  }

  if (remainingBudgetMinor !== null && !matchedEnvelope) {
    lines.push(
      `Remaining across budget envelopes: ${formatMinorToMoney(remainingBudgetMinor, currencyCode)}.`
    );
  }
  if (pendingBills > 0) {
    lines.push(`Heads up: ${pendingBills} pending recurring bill(s) exist.`);
  }

  return { text: lines.join(' '), mood };
}
