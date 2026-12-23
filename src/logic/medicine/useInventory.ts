import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  listMedicationInventory,
  recordManualStockMovement,
  saveRefillRule,
  type MedicationInventoryView,
} from './inventoryRepository';

export type ManualStockAction = 'restock' | 'discarded' | 'correction';

export function useInventory() {
  const focused = useIsFocused();
  const [items, setItems] = useState<MedicationInventoryView[]>([]);
  const [selectedMedId, setSelectedMedId] = useState('');
  const [movementType, setMovementType] = useState<ManualStockAction>('restock');
  const [unitsText, setUnitsText] = useState('');
  const [note, setNote] = useState('');
  const [thresholdText, setThresholdText] = useState('5');
  const [refillEnabled, setRefillEnabled] = useState<'on' | 'off'>('on');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);

  const loadAll = useCallback(async () => {
    const result = await listMedicationInventory();
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setItems(result.data);
  }, []);

  const reload = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await loadAll();
    } catch {
      setError('Could not load inventory.');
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

  async function submitStockMovement() {
    if (inFlight.current) return;
    const units = Number(unitsText.trim());
    if (!Number.isSafeInteger(units) || units === 0) {
      setError('Enter a non-zero whole number of units.');
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await recordManualStockMovement({
        medicationId: selectedMedId,
        movementType,
        units,
        note,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setUnitsText('');
      setNote('');
      setMessage('Stock updated.');
      await loadAll();
    } catch {
      setError('Could not update stock.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function submitRefillRule() {
    if (inFlight.current) return;
    const threshold = Number(thresholdText.trim());
    if (!Number.isSafeInteger(threshold) || threshold < 0) {
      setError('Enter a refill threshold of 0 or more.');
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await saveRefillRule({
        medicationId: selectedMedId,
        thresholdUnits: threshold,
        enabled: refillEnabled === 'on',
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage('Refill threshold saved.');
      await loadAll();
    } catch {
      setError('Could not save refill threshold.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return {
    items,
    selectedMedId,
    setSelectedMedId,
    movementType,
    setMovementType,
    unitsText,
    setUnitsText,
    note,
    setNote,
    thresholdText,
    setThresholdText,
    refillEnabled,
    setRefillEnabled,
    busy,
    error,
    message,
    submitStockMovement,
    submitRefillRule,
  };
}
