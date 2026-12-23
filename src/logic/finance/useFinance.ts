import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { createRecordId } from '../utils/id';
import { fail, type ActionResult } from '../utils/result';
import { listEnvelopes, type BudgetEnvelope } from './envelopeRepository';
import { listFinanceActivity, type FinanceActivity } from './financeActivity';
import {
  createAccount, createCategory, listAccountBalances, listCategories, updateAccount, updateCategory,
  type AccountBalance, type FinanceCategory,
} from './financeCatalog';
import {
  loadFinanceSummary,
  type FinanceDashboardSummary,
} from './financeSummary';
import type { AccountType, CategoryKind } from './financeTypes';
import { parseMoneyInputToMinor } from './moneyMath';
import {
  postTransaction, reverseTransaction,
  type OverspendWarning, type PostTransactionOutcome,
} from './transactionRepository';

export type FinancePage = 'overview' | 'wallet' | 'category' | 'transaction' | 'walletEdit' | 'categoryEdit';
const ACTIVITY_PAGE = 30;

export function categoryParentOptions(categories: readonly FinanceCategory[], kind: CategoryKind, categoryId: string) {
  const descendants = new Set([categoryId]);
  let previousSize = 0;
  while (previousSize !== descendants.size) {
    previousSize = descendants.size;
    for (const item of categories) {
      if (item.parentId && descendants.has(item.parentId)) descendants.add(item.id);
    }
  }
  return categories.filter((item) => item.kind === kind && !descendants.has(item.id));
}

export function useFinance(page: FinancePage) {
  const focused = useIsFocused();
  const [wallets, setWallets] = useState<AccountBalance[]>([]);
  const [categories, setCategories] = useState<FinanceCategory[]>([]);
  const [envelopes, setEnvelopes] = useState<BudgetEnvelope[]>([]);
  const [activity, setActivity] = useState<FinanceActivity[]>([]);
  const [summary, setSummary] = useState<FinanceDashboardSummary | null>(null);
  const [limit, setLimit] = useState(ACTIVITY_PAGE);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingOverspend, setPendingOverspend] = useState<OverspendWarning | null>(null);
  const submitting = useRef(false);

  useEffect(() => {
    if (!focused) return;
    let current = true;

    async function load() {
      setLoading(true);
      setLoadError('');
      const [accounts, income, expenses, envelopeList, history, summaryResult] = await Promise.all([
        listAccountBalances(page === 'overview' || page === 'walletEdit'),
        listCategories('income'),
        listCategories('expense'),
        page === 'transaction' ? listEnvelopes() : null,
        page === 'overview' ? listFinanceActivity(limit + 1) : null,
        page === 'overview' ? loadFinanceSummary() : null,
      ]);
      if (!current) return;
      if (accounts.ok) setWallets(accounts.data);
      if (income.ok && expenses.ok) setCategories([...income.data, ...expenses.data]);
      if (envelopeList?.ok) setEnvelopes(envelopeList.data);
      if (history?.ok) setActivity(history.data);
      if (summaryResult?.ok) setSummary(summaryResult.data);
      const failure = [accounts, income, expenses, envelopeList, history, summaryResult].find(
        (result) => result?.ok === false
      );
      if (failure && !failure.ok) setLoadError(failure.error);
      setLoading(false);
    }
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => {
      current = false;
      clearTimeout(t);
    };
  }, [focused, limit, page, refresh]);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace(page === 'overview' ? '/(tabs)' : '/finance');
  }

  async function submit(action: () => Promise<ActionResult<string>>, close: boolean) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await action();
      if (!result.ok) setError(result.error);
      else if (close) goBack();
      else setRefresh((value) => value + 1);
    } catch {
      setError('Could not save the change. Try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  async function saveTransaction(
    draft: FinanceDraft,
    request: TransactionRequest,
    confirmOverspend = false
  ) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await postDraft(draft, request, wallets, confirmOverspend ? pendingOverspend ?? undefined : undefined);
      if (!result.ok) {
        setPendingOverspend(null);
        setError(result.error);
      } else if (result.data.status === 'overspend_confirmation_required') {
        setPendingOverspend(result.data.warning);
      } else {
        setPendingOverspend(null);
        goBack();
      }
    } catch {
      setError('Could not save the change. Try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return {
    wallets, categories, envelopes, activity: activity.slice(0, limit), summary,
    loading, loadError, error, busy, pendingOverspend,
    clearOverspend: () => setPendingOverspend(null),
    hasMore: activity.length > limit,
    loadMore: () => setLimit((value) => value + ACTIVITY_PAGE),
    retry: () => setRefresh((value) => value + 1),
    goBack,
    saveWallet(name: string, accountType: AccountType, currencyCode: string, opening: string) {
      void submit(async () => {
        const amount = parseMoneyInputToMinor(opening.trim() || '0', true, currencyCode);
        return amount.ok
          ? createAccount({ name, accountType, currencyCode, openingBalanceMinor: amount.data })
          : amount;
      }, true);
    },
    saveCategory(name: string, kind: CategoryKind, parentId: string | undefined) {
      void submit(() => createCategory({ name, kind, parentId }), true);
    },
    updateWallet: (id: string, name: string, isArchived: boolean) =>
      submit(() => updateAccount({ id, name, isArchived }), true),
    updateCategory: (id: string, name: string, parentId?: string) =>
      submit(() => updateCategory({ id, name, parentId }), true),
    saveTransaction,
    reverse: (id: string) => submit(() => reverseTransaction(id), false),
  };
}

export type FinanceDraft = {
  kind: 'income' | 'expense' | 'transfer';
  wallet: string;
  destination: string;
  category: string;
  envelope: string;
  amount: string;
  date: string;
  memo: string;
};

export type TransactionRequest = { signature: string; requestId: string };

export function localDateLabel(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function transactionRequest(draft: FinanceDraft, previous: TransactionRequest | null) {
  const signature = JSON.stringify(draft);
  return previous?.signature === signature ? previous : { signature, requestId: createRecordId() };
}

async function postDraft(
  draft: FinanceDraft,
  request: TransactionRequest,
  wallets: readonly AccountBalance[],
  reviewedWarning?: OverspendWarning
): Promise<ActionResult<PostTransactionOutcome>> {
  const wallet = wallets.find((item) => item.id === draft.wallet);
  if (!wallet) return fail('Choose a wallet.');
  const amount = parseMoneyInputToMinor(draft.amount, false, wallet.currencyCode);
  if (!amount.ok) return amount;
  if (amount.data <= 0) return fail('Enter an amount greater than zero.');

  const date = draft.date.trim();
  const when = new Date(`${date}T12:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(when.getTime()) ||
      localDateLabel(when) !== date || when.getTime() < 0) {
    return fail('Enter a valid date in YYYY-MM-DD format.');
  }

  const common = {
    requestId: request.requestId,
    accountId: draft.wallet,
    amountMinor: amount.data,
    occurredAt: when.getTime(),
    memo: draft.memo,
  };

  if (draft.kind === 'transfer') {
    return postTransaction({
      ...common,
      kind: 'transfer',
      destinationAccountId: draft.destination,
    });
  }

  if (draft.kind === 'income') {
    return postTransaction({
      ...common,
      kind: 'income',
      categoryId: draft.category,
    });
  }

  return postTransaction({
    ...common,
    kind: 'expense',
    categoryId: draft.category,
    envelopeId: draft.envelope || undefined,
    reviewedWarning,
  });
}
