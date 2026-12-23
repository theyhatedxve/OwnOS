// Pure integer-math spending calculator and currency-separated finance summaries.

import { fail, ok, type ActionResult } from '../utils/result';
import { addMinor, isValidMinorInt, subtractMinor } from './moneyMath';

export type CurrencyFlowTotals = {
  currencyCode: string;
  monthIncomeMinor: number;
  monthExpenseMinor: number;
};

export type CurrencyFinanceSummary = {
  currencyCode: string;
  totalWalletMinor: number;
  monthIncomeMinor: number;
  monthExpenseMinor: number;
  netMonthMinor: number;
};

export type SpendingPreview = {
  currencyCode: string;
  plannedSpendMinor: number;
  walletBeforeMinor: number;
  walletAfterMinor: number;
  envelopeBeforeMinor: number | null;
  envelopeAfterMinor: number | null;
  envelopeShortfallMinor: number;
  willOverspendEnvelope: boolean;
  remainingDays: number;
  dailyAllowanceMinor: number;
};

export function summarizeFinanceByCurrency(
  wallets: readonly { currencyCode: string; balanceMinor: number }[],
  flows: readonly CurrencyFlowTotals[]
): ActionResult<CurrencyFinanceSummary[]> {
  const walletTotals = new Map<string, number>();
  const flowByCurrency = new Map<string, CurrencyFlowTotals>();
  const currencies = new Set<string>();

  for (const wallet of wallets) {
    currencies.add(wallet.currencyCode);
    const current = walletTotals.get(wallet.currencyCode) ?? 0;
    const next = addMinor(current, wallet.balanceMinor);
    if (!next.ok) return next;
    walletTotals.set(wallet.currencyCode, next.data);
  }

  for (const flow of flows) {
    currencies.add(flow.currencyCode);
    flowByCurrency.set(flow.currencyCode, flow);
  }

  const summaries: CurrencyFinanceSummary[] = [];
  const sortedCurrencies = Array.from(currencies).sort();

  for (const currencyCode of sortedCurrencies) {
    const totalWalletMinor = walletTotals.get(currencyCode) ?? 0;
    const flow = flowByCurrency.get(currencyCode);
    const monthIncomeMinor = flow?.monthIncomeMinor ?? 0;
    const monthExpenseMinor = flow?.monthExpenseMinor ?? 0;
    const net = subtractMinor(monthIncomeMinor, monthExpenseMinor);
    if (!net.ok) return net;

    summaries.push({
      currencyCode,
      totalWalletMinor,
      monthIncomeMinor,
      monthExpenseMinor,
      netMonthMinor: net.data,
    });
  }

  return ok(summaries);
}

export function remainingDaysInMonth(nowMs = Date.now()): number {
  const now = new Date(nowMs);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(1, lastDay - now.getDate() + 1);
}

export function computeSpendingPreview(params: {
  currencyCode: string;
  plannedSpendMinor: number;
  walletBalanceMinor: number;
  envelopeRemainingMinor: number | null;
  remainingDays: number;
}): ActionResult<SpendingPreview> {
  if (!isValidMinorInt(params.plannedSpendMinor) || params.plannedSpendMinor < 0) {
    return fail('Enter a planned spend of zero or more.');
  }

  if (!Number.isSafeInteger(params.remainingDays) || params.remainingDays < 1) {
    return fail('Remaining days must be at least 1.');
  }

  const walletAfter = subtractMinor(
    params.walletBalanceMinor,
    params.plannedSpendMinor
  );
  if (!walletAfter.ok) return walletAfter;

  let envelopeAfterMinor: number | null = null;
  let envelopeShortfallMinor = 0;
  let willOverspendEnvelope = false;

  if (params.envelopeRemainingMinor !== null) {
    const envAfter = subtractMinor(
      params.envelopeRemainingMinor,
      params.plannedSpendMinor
    );
    if (!envAfter.ok) return envAfter;
    envelopeAfterMinor = envAfter.data;
    willOverspendEnvelope = envAfter.data < 0;
    envelopeShortfallMinor = willOverspendEnvelope ? Math.abs(envAfter.data) : 0;
  }

  const allowanceBase =
    envelopeAfterMinor !== null ? envelopeAfterMinor : walletAfter.data;
  const dailyAllowanceMinor =
    allowanceBase > 0 ? Math.trunc(allowanceBase / params.remainingDays) : 0;

  return ok({
    currencyCode: params.currencyCode,
    plannedSpendMinor: params.plannedSpendMinor,
    walletBeforeMinor: params.walletBalanceMinor,
    walletAfterMinor: walletAfter.data,
    envelopeBeforeMinor: params.envelopeRemainingMinor,
    envelopeAfterMinor,
    envelopeShortfallMinor,
    willOverspendEnvelope,
    remainingDays: params.remainingDays,
    dailyAllowanceMinor,
  });
}
