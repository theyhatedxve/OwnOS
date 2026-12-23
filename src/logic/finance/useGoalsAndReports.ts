import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { listEnvelopes, type BudgetEnvelope } from './envelopeRepository';
import {
  loadFinanceReport,
  type FinanceReportResult,
  type ReportKindFilter,
} from './financeReports';
import {
  archiveSavingsGoal,
  createSavingsGoal,
  listSavingsGoals,
  recordGoalMovement,
  type SavingsGoalView,
} from './goalsRepository';
import { DEFAULT_CURRENCY_CODE, parseMoneyInputToMinor } from './moneyMath';

function currentMonthString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function useGoals() {
  const focused = useIsFocused();
  const [goals, setGoals] = useState<SavingsGoalView[]>([]);
  const [envelopes, setEnvelopes] = useState<BudgetEnvelope[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [name, setName] = useState('');
  const [currencyCode, setCurrencyCode] = useState(DEFAULT_CURRENCY_CODE);
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [linkedEnvelopeId, setLinkedEnvelopeId] = useState('');

  const [moveGoalId, setMoveGoalId] = useState('');
  const [moveAmount, setMoveAmount] = useState('');
  const [moveNote, setMoveNote] = useState('');

  const inFlight = useRef(false);

  const loadAll = useCallback(async () => {
    const [goalsResult, envelopesResult] = await Promise.all([
      listSavingsGoals(),
      listEnvelopes(),
    ]);
    if (!goalsResult.ok) {
      setError(goalsResult.error);
      return;
    }
    if (!envelopesResult.ok) {
      setError(envelopesResult.error);
      return;
    }
    setGoals(goalsResult.data);
    setEnvelopes(envelopesResult.data);
  }, []);

  const reload = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await loadAll();
    } catch {
      setError('Could not load savings goals.');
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

  async function addGoal() {
    if (inFlight.current) return;
    const parsedTarget = parseMoneyInputToMinor(targetAmount, false, currencyCode);
    if (!parsedTarget.ok) {
      setError(parsedTarget.error);
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await createSavingsGoal({
        name,
        targetMinor: parsedTarget.data,
        currencyCode,
        targetDate: targetDate || undefined,
        linkedEnvelopeId: linkedEnvelopeId || undefined,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setName('');
      setTargetAmount('');
      setTargetDate('');
      setLinkedEnvelopeId('');
      setMessage('Savings goal created.');
      await loadAll();
    } catch {
      setError('Could not create savings goal.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function saveMovement(direction: 'add' | 'withdraw') {
    if (inFlight.current) return;
    const goal = goals.find((item) => item.id === moveGoalId);
    if (!goal) {
      setError('Choose a savings goal.');
      return;
    }

    const parsed = parseMoneyInputToMinor(moveAmount, false, goal.currencyCode);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    if (parsed.data <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const signedMinor = direction === 'add' ? parsed.data : -parsed.data;
      const result = await recordGoalMovement({
        goalId: goal.id,
        amountMinor: signedMinor,
        note: moveNote || undefined,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMoveAmount('');
      setMoveNote('');
      setMessage(
        direction === 'add'
          ? 'Goal contribution recorded.'
          : 'Goal withdrawal recorded.'
      );
      await loadAll();
    } catch {
      setError('Could not record goal movement.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function archiveGoal(goalId: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await archiveSavingsGoal(goalId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (moveGoalId === goalId) setMoveGoalId('');
      setMessage('Savings goal archived.');
      await loadAll();
    } catch {
      setError('Could not archive savings goal.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return {
    goals,
    envelopes,
    busy,
    error,
    message,
    name,
    setName,
    currencyCode,
    setCurrencyCode(code: string) {
      setCurrencyCode(code);
      setLinkedEnvelopeId('');
    },
    targetAmount,
    setTargetAmount,
    targetDate,
    setTargetDate,
    linkedEnvelopeId,
    setLinkedEnvelopeId,
    moveGoalId,
    setMoveGoalId,
    moveAmount,
    setMoveAmount,
    moveNote,
    setMoveNote,
    addGoal,
    saveMovement,
    archiveGoal,
  };
}

export function useFinanceReports() {
  const focused = useIsFocused();
  const [month, setMonth] = useState(currentMonthString);
  const [kind, setKind] = useState<ReportKindFilter>('all');
  const [search, setSearch] = useState('');
  const [report, setReport] = useState<FinanceReportResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const runReport = useCallback(async () => {
    setLoading(true);
    setError('');
    const result = await loadFinanceReport({ month, kind, search });
    if (!result.ok) {
      setError(result.error);
      setReport(null);
    } else {
      setReport(result.data);
    }
    setLoading(false);
  }, [kind, month, search]);

  useEffect(() => {
    if (!focused) return;
    const t = setTimeout(() => {
      void runReport();
    }, 0);
    return () => clearTimeout(t);
  }, [focused, runReport]);

  return {
    month,
    setMonth,
    kind,
    setKind,
    search,
    setSearch,
    report,
    loading,
    error,
    runReport,
  };
}
