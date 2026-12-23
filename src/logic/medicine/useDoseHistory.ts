import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  correctMissedDoseToTaken,
  listDoseHistory,
  reconcileMissedDoses,
  type DoseHistoryEntry,
  type DoseHistoryFilter,
} from './doseRepository';

export function useDoseHistory() {
  const focused = useIsFocused();
  const [filter, setFilter] = useState<DoseHistoryFilter>('all');
  const [entries, setEntries] = useState<DoseHistoryEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);

  const load = useCallback(async (selectedFilter: DoseHistoryFilter) => {
    await reconcileMissedDoses();
    const result = await listDoseHistory(selectedFilter);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEntries(result.data);
  }, []);

  const reload = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await load(filter);
    } catch {
      setError('Could not load dose history.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [filter, load]);

  useEffect(() => {
    if (!focused) return;
    const t = setTimeout(() => {
      void reload();
    }, 0);
    return () => clearTimeout(t);
  }, [focused, reload]);

  async function markTakenLate(occurrenceId: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await correctMissedDoseToTaken(occurrenceId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage('Missed dose corrected to taken.');
      await load(filter);
    } catch {
      setError('Could not update dose history.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return {
    filter,
    setFilter,
    entries,
    busy,
    error,
    message,
    markTakenLate,
  };
}
