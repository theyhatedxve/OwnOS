import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';

import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  type NotificationPermissionState,
} from '../notifications/permissions';
import { reconcileRemindersOnUnlock } from '../notifications/reconcileOnUnlock';

import {
  listTodayDoseOccurrences,
  reconcileMissedDoses,
  recordDoseAction,
  syncUpcomingDoseOccurrences,
  type DoseOccurrenceView,
} from './doseRepository';
import {
  createMedication,
  createMedicationSchedule,
  listMedicationsWithSchedules,
  toggleMedicationActive,
  toggleScheduleActive,
  type MedicationView,
} from './medicineRepository';
import { localIsoDate, type ScheduleFrequency } from './medicineRules';

export function useMedicine() {
  const focused = useIsFocused();
  const [medications, setMedications] = useState<MedicationView[]>([]);
  const [todayDoses, setTodayDoses] = useState<DoseOccurrenceView[]>([]);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>('granted');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // New medication form state
  const [displayName, setDisplayName] = useState('');
  const [form, setForm] = useState('');
  const [strengthLabel, setStrengthLabel] = useState('');
  const [instructions, setInstructions] = useState('');

  // New schedule form state
  const [selectedMedId, setSelectedMedId] = useState('');
  const [doseLabel, setDoseLabel] = useState('1 tablet');
  const [doseUnitsText, setDoseUnitsText] = useState('1');
  const [frequency, setFrequency] = useState<ScheduleFrequency>('daily');
  const [timeHHMM, setTimeHHMM] = useState('08:00');
  const [startDate, setStartDate] = useState(() => localIsoDate());
  const [endDate, setEndDate] = useState('');

  const inFlight = useRef(false);

  const loadAll = useCallback(async () => {
    const sync = await syncUpcomingDoseOccurrences();
    if (!sync.ok) {
      setError(sync.error);
      return;
    }
    await reconcileMissedDoses();

    const [medsResult, dosesResult, permStatus] = await Promise.all([
      listMedicationsWithSchedules(),
      listTodayDoseOccurrences(),
      getNotificationPermissionStatus(),
    ]);
    if (!medsResult.ok) {
      setError(medsResult.error);
      return;
    }
    if (!dosesResult.ok) {
      setError(dosesResult.error);
      return;
    }
    setMedications(medsResult.data);
    setTodayDoses(dosesResult.data);
    setNotificationPermission(permStatus);
  }, []);

  const reload = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await loadAll();
    } catch {
      setError('Could not load medications.');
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

  async function addMedication() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await createMedication({
        displayName,
        form,
        strengthLabel,
        instructions,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDisplayName('');
      setForm('');
      setStrengthLabel('');
      setInstructions('');
      setSelectedMedId(result.data);
      setMessage('Medication added.');
      await loadAll();
    } catch {
      setError('Could not save medication.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function addSchedule() {
    if (inFlight.current) return;
    const parsedUnits = Number(doseUnitsText.trim());
    if (!Number.isSafeInteger(parsedUnits) || parsedUnits <= 0) {
      setError('Units per dose must be a whole number of 1 or more.');
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await createMedicationSchedule({
        medicationId: selectedMedId,
        doseLabel,
        doseUnits: parsedUnits,
        frequency,
        timeHHMM,
        startDate,
        endDate,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEndDate('');
      setMessage('Schedule added.');
      await loadAll();
    } catch {
      setError('Could not save schedule.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function toggleMedication(id: string, isActive: boolean) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await toggleMedicationActive(id, isActive);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(isActive ? 'Medication resumed.' : 'Medication paused.');
      await loadAll();
    } catch {
      setError('Could not update medication.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function toggleSchedule(id: string, isActive: boolean) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await toggleScheduleActive(id, isActive);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(isActive ? 'Schedule resumed.' : 'Schedule paused.');
      await loadAll();
    } catch {
      setError('Could not update schedule.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function actOnDose(
    occurrenceId: string,
    action: 'taken' | 'skipped' | 'snoozed',
    snoozeMinutes = 15
  ) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await recordDoseAction({
        occurrenceId,
        action,
        snoozeMinutes,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const baseMsg =
        action === 'taken'
          ? 'Dose marked taken.'
          : action === 'skipped'
            ? 'Dose marked skipped.'
            : `Dose snoozed ${snoozeMinutes} minutes.`;
      setMessage(
        result.data.warning ? `${baseMsg} ${result.data.warning}` : baseMsg
      );
      await loadAll();
    } catch {
      setError('Could not record dose action.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function enableReminders() {
    if (notificationPermission === 'denied') {
      await Linking.openSettings().catch(() => {});
      return;
    }
    const next = await requestNotificationPermission();
    setNotificationPermission(next);
    if (next === 'granted') {
      const reconciled = await reconcileRemindersOnUnlock();
      setMessage(
        reconciled.rescheduledCount > 0
          ? `Notifications enabled. Restored ${reconciled.rescheduledCount} reminders.`
          : 'Notifications enabled.'
      );
      await loadAll();
    }
  }

  return {
    medications,
    todayDoses,
    notificationPermission,
    busy,
    error,
    message,
    displayName,
    setDisplayName,
    form,
    setForm,
    strengthLabel,
    setStrengthLabel,
    instructions,
    setInstructions,
    selectedMedId,
    setSelectedMedId,
    doseLabel,
    setDoseLabel,
    doseUnitsText,
    setDoseUnitsText,
    frequency,
    setFrequency,
    timeHHMM,
    setTimeHHMM,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    addMedication,
    addSchedule,
    toggleMedication,
    toggleSchedule,
    actOnDose,
    enableReminders,
    reload,
  };
}
