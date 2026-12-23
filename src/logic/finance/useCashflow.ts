import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';

import type { IncomeMonthPoint } from '../dashboard/dashboardOverview';
import {
  deleteCashflowRecord,
  ENVELOPE_PALETTE,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  listCashflowRecords,
  listIncomeEnvelopeChoices,
  loadLiteralEnvelopes,
  saveExpenseRecord,
  saveIncomeRecord,
  type CashflowKind,
  type CashflowRecord,
  type IncomeEnvelopeChoice,
  type LiteralEnvelopeCard,
} from './cashflowRepository';
import {
  listAccountBalances,
  type AccountBalance,
} from './financeCatalog';
import {
  DEFAULT_CURRENCY_CODE,
  formatMinorToInput,
  parseMoneyInputToMinor,
} from './moneyMath';

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatIso(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseIsoDate(raw: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!match) return null;
  const d = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    12,
    0,
    0,
    0
  );
  return formatIso(d.getTime()) === raw.trim() ? d.getTime() : null;
}

export function useCashflow(kind: CashflowKind, onSaved?: () => void) {
  const isFocused = useIsFocused();
  const [records, setRecords] = useState<CashflowRecord[]>([]);
  const [wallets, setWallets] = useState<AccountBalance[]>([]);
  const [envelopes, setEnvelopes] = useState<LiteralEnvelopeCard[]>([]);
  const [incomeChoices, setIncomeChoices] = useState<IncomeEnvelopeChoice[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals
  const [previewRecord, setPreviewRecord] = useState<CashflowRecord | null>(
    null
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form fields
  const [formSource, setFormSource] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formCurrency, setFormCurrency] = useState(DEFAULT_CURRENCY_CODE);
  const [formCategory, setFormCategory] = useState<string>(
    kind === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
  );
  const [formDate, setFormDate] = useState(todayIso());
  const [formNotes, setFormNotes] = useState('');
  // For income: optional per-envelope allocations { [envelopeId]: '500' }
  const [envelopeSplits, setEnvelopeSplits] = useState<Record<string, string>>(
    {}
  );
  // For expense: optional chosen envelope (defaults to Extra Money)
  const [selectedExpenseEnvelopeId, setSelectedExpenseEnvelopeId] = useState<
    string | null
  >(null);
  const [selectedWalletId, setSelectedWalletId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [listRes, envRes, choicesRes, walletRes] = await Promise.all([
      listCashflowRecords(kind),
      loadLiteralEnvelopes(DEFAULT_CURRENCY_CODE),
      kind === 'income' ? listIncomeEnvelopeChoices() : Promise.resolve(null),
      listAccountBalances(false),
    ]);

    if (listRes.ok) setRecords(listRes.data);
    if (envRes.ok) setEnvelopes(envRes.data.envelopes);
    if (choicesRes?.ok) setIncomeChoices(choicesRes.data);
    if (walletRes.ok) setWallets(walletRes.data);

    setErrorMessage(
      !listRes.ok ? listRes.error : choicesRes && !choicesRes.ok ? choicesRes.error : null
    );
    setIsLoading(false);
  }, [kind]);

  useEffect(() => {
    if (!isFocused) return;
    const t = setTimeout(() => {
      void reload();
    }, 0);
    return () => clearTimeout(t);
  }, [isFocused, reload]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (selectedCategory && rec.categoryName !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        rec.source.toLowerCase().includes(q) ||
        rec.categoryName.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, selectedCategory]);

  const stats = useMemo(() => {
    const now = new Date();
    const startOfMonthMs = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    ).getTime();

    const currencyCode = records[0]?.currencyCode ?? DEFAULT_CURRENCY_CODE;
    let thisMonthMinor = 0;
    let allTimeMinor = 0;
    const categoryTotals = new Map<string, number>();

    const series: IncomeMonthPoint[] = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      series.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { month: 'short' }),
        amountMinor: 0,
      });
    }
    const seriesMap = new Map(series.map((p) => [p.key, p]));

    for (const rec of records) {
      allTimeMinor += rec.amountMinor;
      if (rec.occurredAt >= startOfMonthMs) {
        thisMonthMinor += rec.amountMinor;
      }
      categoryTotals.set(
        rec.categoryName,
        (categoryTotals.get(rec.categoryName) ?? 0) + rec.amountMinor
      );
      const d = new Date(rec.occurredAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = seriesMap.get(key);
      if (bucket) bucket.amountMinor += rec.amountMinor;
    }

    let topCategory = '—';
    let topAmt = 0;
    for (const [cat, amt] of categoryTotals.entries()) {
      if (amt > topAmt) {
        topAmt = amt;
        topCategory = cat;
      }
    }

    return {
      currencyCode,
      thisMonthMinor,
      allTimeMinor,
      topCategory,
      entriesCount: records.length,
      series,
    };
  }, [records]);

  const nonExtraEnvelopes = useMemo(
    () => envelopes.filter((e) => !e.isExtraMoney),
    [envelopes]
  );

  const incomeEnvelopes = incomeChoices
    .filter((envelope) => envelope.currencyCode === formCurrency)
    .map((envelope) => ({ ...envelope, readOnly: false }));

  const editingRecord = records.find((record) => record.id === editingId);
  for (const allocation of editingRecord?.incomeAllocations ?? []) {
    if (!incomeEnvelopes.some((envelope) => envelope.id === allocation.envelopeId)) {
      incomeEnvelopes.push({
        id: allocation.envelopeId,
        name: allocation.name,
        currencyCode: formCurrency,
        colorToken: ENVELOPE_PALETTE[0],
        readOnly: true,
      });
    }
  }

  function changeFormCurrency(currencyCode: string) {
    if (currencyCode === formCurrency || (kind === 'income' && editingId)) return;
    if (kind === 'income') setEnvelopeSplits({});
    setFormCurrency(currencyCode);
  }

  const extraMoneyPreviewMinor = useMemo(() => {
    const amount = parseMoneyInputToMinor(formAmount, false, formCurrency);
    if (!amount.ok) return 0;

    let allocated = 0;
    for (const value of Object.values(envelopeSplits)) {
      const parsed = parseMoneyInputToMinor(value, false, formCurrency);
      if (parsed.ok) allocated += parsed.data;
    }
    return Math.max(0, amount.data - allocated);
  }, [formAmount, formCurrency, envelopeSplits]);

  function openNewModal() {
    setFormError(null);
    setEditingId(null);
    setFormSource('');
    setFormAmount('');
    setFormCurrency(DEFAULT_CURRENCY_CODE);
    setFormCategory(
      kind === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]
    );
    setFormDate(todayIso());
    setFormNotes('');
    setEnvelopeSplits({});
    setSelectedExpenseEnvelopeId(null);
    setSelectedWalletId(wallets[0]?.id ?? '');
    setFormOpen(true);
  }

  function openEditModal(rec: CashflowRecord) {
    setPreviewRecord(null);
    setFormError(null);
    setEditingId(rec.id);
    setFormSource(rec.source);
    setFormAmount(formatMinorToInput(rec.amountMinor, rec.currencyCode));
    setFormCurrency(rec.currencyCode);
    setFormCategory(rec.categoryName);
    setFormDate(formatIso(rec.occurredAt));
    setFormNotes(rec.notes);
    setEnvelopeSplits(Object.fromEntries(
      rec.incomeAllocations.map((allocation) => [
        allocation.envelopeId,
        formatMinorToInput(allocation.amountMinor, rec.currencyCode),
      ])
    ));
    setSelectedExpenseEnvelopeId(null);
    setSelectedWalletId('');
    setFormOpen(true);
  }

  async function saveForm() {
    if (isSaving) return;
    const parsedAmt = parseMoneyInputToMinor(formAmount, false, formCurrency);
    if (!parsedAmt.ok || parsedAmt.data <= 0) {
      setFormError('Enter a valid amount greater than 0.');
      return;
    }
    const occurredAt = parseIsoDate(formDate);
    if (occurredAt === null) {
      setFormError('Use YYYY-MM-DD format for date.');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      if (kind === 'income') {
        const allocations: { envelopeId: string; amountMinor: number }[] = [];
        for (const [envelopeId, value] of Object.entries(envelopeSplits)) {
          if (!value.trim()) continue;

          const parsed = parseMoneyInputToMinor(value, false, formCurrency);
          if (!parsed.ok) {
            const name = incomeEnvelopes.find((envelope) => envelope.id === envelopeId)?.name;
            setFormError(`Invalid amount for ${name ?? 'this envelope'}.`);
            return;
          }
          if (parsed.data > 0) {
            allocations.push({ envelopeId, amountMinor: parsed.data });
          }
        }

        const res = await saveIncomeRecord({
          id: editingId ?? undefined,
          source: formSource,
          amountMinor: parsedAmt.data,
          currencyCode: formCurrency,
          categoryName: formCategory,
          occurredAt,
          notes: formNotes,
          accountId: selectedWalletId || undefined,
          allocations,
        });
        if (!res.ok) {
          setFormError(res.error);
          return;
        }
      } else {
        const res = await saveExpenseRecord({
          id: editingId ?? undefined,
          source: formSource,
          amountMinor: parsedAmt.data,
          currencyCode: formCurrency,
          categoryName: formCategory,
          occurredAt,
          notes: formNotes,
          accountId: selectedWalletId || undefined,
          envelopeId: selectedExpenseEnvelopeId,
        });
        if (!res.ok) {
          setFormError(res.error);
          return;
        }
      }

      setFormOpen(false);
      setEditingId(null);
      await reload();
      onSaved?.();
    } finally {
      setIsSaving(false);
    }
  }

  function confirmDelete(rec: CashflowRecord) {
    Alert.alert(
      `Delete ${rec.source}?`,
      `This removes the ${kind} entry and updates your envelope balance.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const res = await deleteCashflowRecord(rec.id);
            if (!res.ok) {
              setErrorMessage(res.error);
              return;
            }
            setPreviewRecord(null);
            await reload();
          },
        },
      ]
    );
  }

  return {
    records: filteredRecords,
    wallets,
    selectedWalletId,
    setSelectedWalletId,
    envelopes,
    nonExtraEnvelopes,
    incomeEnvelopes,
    extraMoneyPreviewMinor,
    stats,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    isLoading,
    isSaving,
    errorMessage,
    previewRecord,
    setPreviewRecord,
    formOpen,
    setFormOpen,
    editingId,
    formSource,
    setFormSource,
    formAmount,
    setFormAmount,
    formCurrency,
    changeFormCurrency,
    formCategory,
    setFormCategory,
    formDate,
    setFormDate,
    formNotes,
    setFormNotes,
    envelopeSplits,
    setEnvelopeSplit: (envId: string, val: string) =>
      setEnvelopeSplits((prev) => ({ ...prev, [envId]: val })),
    selectedExpenseEnvelopeId,
    setSelectedExpenseEnvelopeId,
    formError,
    openNewModal,
    openEditModal,
    saveForm,
    confirmDelete,
    goBack: () => {
      if (router.canGoBack()) router.back();
      else router.replace('/finance');
    },
  };
}
