import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { listEnvelopes, type BudgetEnvelope } from './envelopeRepository';
import {
  listAccountBalances,
  listCategories,
  type AccountBalance,
  type FinanceCategory,
} from './financeCatalog';
import { parseMoneyInputToMinor } from './moneyMath';
import {
  approveRecurringOccurrence,
  createRecurringRule,
  listRecurringData,
  skipRecurringOccurrence,
  syncDueRecurringOccurrences,
  toggleRecurringRuleActive,
  type PendingOccurrenceView,
  type RecurringRuleView,
} from './recurringRepository';
import {
  formatDueDate,
  parseRecurringStartDate,
  type RecurringCadence,
} from './recurringRules';
import type { OverspendWarning } from './transactionRepository';

export type PendingApprovalOverspend = {
  occurrenceId: string;
  warning: OverspendWarning;
};

export function useRecurring() {
  const focused = useIsFocused();
  const [rules, setRules] = useState<RecurringRuleView[]>([]);
  const [pending, setPending] = useState<PendingOccurrenceView[]>([]);
  const [wallets, setWallets] = useState<AccountBalance[]>([]);
  const [categories, setCategories] = useState<FinanceCategory[]>([]);
  const [envelopes, setEnvelopes] = useState<BudgetEnvelope[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [pendingOverspend, setPendingOverspend] =
    useState<PendingApprovalOverspend | null>(null);

  const [name, setName] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [envelopeId, setEnvelopeId] = useState('');
  const [amount, setAmount] = useState('');
  const [cadence, setCadence] = useState<RecurringCadence>('monthly');
  const [firstDueDate, setFirstDueDate] = useState(() =>
    formatDueDate(Date.now())
  );

  const inFlight = useRef(false);

  const loadAll = useCallback(async () => {
    const sync = await syncDueRecurringOccurrences();
    if (!sync.ok) {
      setError(sync.error);
      return;
    }

    const [data, accounts, expenseCategories, envelopeList] =
      await Promise.all([
        listRecurringData(),
        listAccountBalances(false),
        listCategories('expense'),
        listEnvelopes(),
      ]);

    if (!data.ok) {
      setError(data.error);
      return;
    }
    if (!accounts.ok) {
      setError(accounts.error);
      return;
    }
    if (!expenseCategories.ok) {
      setError(expenseCategories.error);
      return;
    }
    if (!envelopeList.ok) {
      setError(envelopeList.error);
      return;
    }

    setRules(data.data.rules);
    setPending(data.data.pending);
    setWallets(accounts.data);
    setCategories(expenseCategories.data);
    setEnvelopes(envelopeList.data);
  }, []);

  const reload = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await loadAll();
    } catch {
      setError('Could not load recurring bills. Try again.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [loadAll]);

  useEffect(() => {
    if (!focused) return;
    const t = setTimeout(() => {
      void reload();
    }, 0);
    return () => clearTimeout(t);
  }, [focused, reload]);

  async function saveRule() {
    if (inFlight.current) return;
    const wallet = wallets.find((item) => item.id === walletId);
    if (!wallet) {
      setError('Choose an active wallet.');
      return;
    }

    const parsedAmount = parseMoneyInputToMinor(
      amount,
      false,
      wallet.currencyCode
    );
    if (!parsedAmount.ok) {
      setError(parsedAmount.error);
      return;
    }

    const parsedDate = parseRecurringStartDate(firstDueDate);
    if (!parsedDate.ok) {
      setError(parsedDate.error);
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const created = await createRecurringRule({
        name,
        accountId: walletId,
        categoryId,
        envelopeId: envelopeId || undefined,
        amountMinor: parsedAmount.data,
        cadence,
        firstDueAt: parsedDate.data,
      });

      if (!created.ok) {
        setError(created.error);
        return;
      }

      setName('');
      setAmount('');
      setEnvelopeId('');
      setMessage('Recurring bill rule saved.');
      await loadAll();
    } catch {
      setError('Could not save recurring bill. Try again.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function approve(occurrenceId: string, confirmOverspend = false) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await approveRecurringOccurrence(
        occurrenceId,
        confirmOverspend && pendingOverspend?.occurrenceId === occurrenceId
          ? pendingOverspend.warning
          : undefined
      );
      if (!result.ok) {
        setPendingOverspend(null);
        setError(result.error);
        return;
      }

      if (result.data.status === 'overspend_confirmation_required') {
        setPendingOverspend({
          occurrenceId,
          warning: result.data.warning,
        });
        return;
      }

      setPendingOverspend(null);
      setMessage('Recurring bill approved and posted.');
      await loadAll();
    } catch {
      setError('Could not approve this bill. Try again.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function skip(occurrenceId: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await skipRecurringOccurrence(occurrenceId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPendingOverspend(null);
      setMessage('Recurring bill skipped with no balance impact.');
      await loadAll();
    } catch {
      setError('Could not skip this bill. Try again.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function toggleRule(ruleId: string, isActive: boolean) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await toggleRecurringRuleActive(ruleId, isActive);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(isActive ? 'Recurring rule resumed.' : 'Recurring rule paused.');
      await loadAll();
    } catch {
      setError('Could not update recurring rule.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return {
    rules,
    pending,
    wallets,
    categories,
    envelopes,
    busy,
    error,
    message,
    pendingOverspend,
    clearOverspend: () => setPendingOverspend(null),
    name,
    setName,
    walletId,
    setWalletId(id: string) {
      setWalletId(id);
      setEnvelopeId('');
    },
    categoryId,
    setCategoryId,
    envelopeId,
    setEnvelopeId,
    amount,
    setAmount,
    cadence,
    setCadence,
    firstDueDate,
    setFirstDueDate,
    reload,
    saveRule,
    approve,
    skip,
    toggleRule,
  };
}
