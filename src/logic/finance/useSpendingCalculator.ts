import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';

import {
  loadBudget,
  type BudgetEnvelopeBalance,
} from './budgetRepository';
import {
  listAccountBalances,
  type AccountBalance,
} from './financeCatalog';
import { parseMoneyInputToMinor } from './moneyMath';
import {
  computeSpendingPreview,
  remainingDaysInMonth,
  type SpendingPreview,
} from './spendingCalculator';

function currentMonthString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function useSpendingCalculator() {
  const focused = useIsFocused();
  const [wallets, setWallets] = useState<AccountBalance[]>([]);
  const [envelopes, setEnvelopes] = useState<BudgetEnvelopeBalance[]>([]);
  const [walletId, setWalletId] = useState('');
  const [envelopeId, setEnvelopeId] = useState('');
  const [amount, setAmount] = useState('');
  const [daysText, setDaysText] = useState(() => String(remainingDaysInMonth()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!focused) return;
    let active = true;

    async function loadWallets() {
      setLoading(true);
      setError('');
      const result = await listAccountBalances(false);
      if (!active) return;
      if (!result.ok) {
        setError(result.error);
      } else {
        setWallets(result.data);
        if (!walletId && result.data[0]) {
          setWalletId(result.data[0].id);
        }
      }
      setLoading(false);
    }

    const t = setTimeout(() => {
      void loadWallets();
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [focused, walletId]);

  const selectedWallet = wallets.find((item) => item.id === walletId) ?? null;

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      if (!focused || !selectedWallet) {
        setEnvelopes([]);
        return;
      }
      void (async () => {
        const result = await loadBudget(
          currentMonthString(),
          selectedWallet.currencyCode
        );
        if (!active) return;
        if (result.ok) {
          setEnvelopes(result.data.envelopes);
        } else {
          setEnvelopes([]);
        }
      })();
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [focused, selectedWallet]);

  const selectedEnvelope =
    envelopes.find((item) => item.id === envelopeId) ?? null;

  let preview: SpendingPreview | null = null;
  let previewError = '';

  if (selectedWallet) {
    const parsedDays = Number(daysText.trim());
    const parsedSpend = parseMoneyInputToMinor(
      amount.trim() || '0',
      false,
      selectedWallet.currencyCode
    );

    if (!parsedSpend.ok) {
      previewError = parsedSpend.error;
    } else if (!Number.isSafeInteger(parsedDays) || parsedDays < 1) {
      previewError = 'Enter remaining days of 1 or more.';
    } else {
      const computed = computeSpendingPreview({
        currencyCode: selectedWallet.currencyCode,
        plannedSpendMinor: parsedSpend.data,
        walletBalanceMinor: selectedWallet.balanceMinor,
        envelopeRemainingMinor: selectedEnvelope
          ? selectedEnvelope.remainingMinor
          : null,
        remainingDays: parsedDays,
      });

      if (computed.ok) {
        preview = computed.data;
      } else {
        previewError = computed.error;
      }
    }
  }

  return {
    wallets,
    envelopes,
    selectedWallet,
    selectedEnvelope,
    walletId,
    setWalletId(id: string) {
      setWalletId(id);
      setEnvelopeId('');
    },
    envelopeId,
    setEnvelopeId,
    amount,
    setAmount,
    daysText,
    setDaysText,
    loading,
    error,
    preview,
    previewError,
  };
}
