import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { useAuth } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import {
  runFullIntegrityCheck,
  type FullIntegrityReport,
} from '../database/fullIntegrity';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  type NotificationPermissionState,
} from '../notifications/permissions';
import { reconcileRemindersOnUnlock } from '../notifications/reconcileOnUnlock';

function goBackHome() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)');
  }
}

export function useSettings() {
  const isFocused = useIsFocused();
  const {
    biometricAvailable,
    biometricEnabled,
    toggleBiometrics,
    lockNow,
    resetApp,
  } = useAuth();

  const {
    preferences,
    palette,
    isDark,
    setThemeMode,
    setLargeText,
    setReduceMotion,
    setMaskNotifications,
  } = usePreferences();

  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>('undetermined');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [integrityReport, setIntegrityReport] =
    useState<FullIntegrityReport | null>(null);
  const [runningDiagnostics, setRunningDiagnostics] = useState(false);

  async function refreshPermissions() {
    const current = await getNotificationPermissionStatus();
    setNotificationPermission(current);
  }

  useEffect(() => {
    if (!isFocused) return;
    const t = setTimeout(() => {
      void refreshPermissions();
    }, 0);

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshPermissions();
      }
    });

    return () => {
      clearTimeout(t);
      subscription.remove();
    };
  }, [isFocused]);

  async function handleToggleBiometrics(nextValue: boolean) {
    setErrorMessage(null);
    setStatusMessage(null);

    const result = await toggleBiometrics(nextValue);
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    setStatusMessage(
      nextValue ? 'Biometric unlock enabled.' : 'Biometric unlock turned off.'
    );
  }

  async function handleRequestNotifications() {
    setErrorMessage(null);
    const updated = await requestNotificationPermission();
    setNotificationPermission(updated);

    if (updated === 'denied') {
      setErrorMessage(
        'Notifications are blocked by Android. Tap "Open System Settings" to enable them.'
      );
    } else if (updated === 'granted') {
      setStatusMessage('Notification permission granted.');
    }
  }

  async function handleOpenSystemSettings() {
    await Linking.openSettings().catch(() => {
      setErrorMessage('Could not open Android system settings.');
    });
  }

  async function handleRunIntegrityCheck() {
    if (runningDiagnostics) return;
    setRunningDiagnostics(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await runFullIntegrityCheck();
      if (!result.ok) {
        setIntegrityReport(null);
        setErrorMessage(result.error);
        return;
      }
      setIntegrityReport(result.data);
      if (result.data.allPassed) {
        setStatusMessage(
          `All integrity checks passed (schema v${result.data.schemaVersion}).`
        );
      } else {
        setErrorMessage('One or more integrity checks reported an issue.');
      }
    } finally {
      setRunningDiagnostics(false);
    }
  }

  async function handleReconcileReminders() {
    if (runningDiagnostics) return;
    setRunningDiagnostics(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const summary = await reconcileRemindersOnUnlock();
      setNotificationPermission(summary.permissionStatus);
      setStatusMessage(
        summary.rescheduledCount > 0
          ? `Reconciled reminders: restored ${summary.rescheduledCount} local alarms.`
          : 'All local reminders are up to date.'
      );
    } catch {
      setErrorMessage('Could not reconcile local reminders.');
    } finally {
      setRunningDiagnostics(false);
    }
  }

  async function handleResetApp() {
    if (runningDiagnostics) return;
    setRunningDiagnostics(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await resetApp();
      if (!result.ok) {
        setErrorMessage(result.error);
      }
    } finally {
      setRunningDiagnostics(false);
    }
  }

  const permissionBadgeLabel =
    notificationPermission === 'granted'
      ? 'Granted'
      : notificationPermission === 'denied'
        ? 'Denied in OS'
        : 'Not requested';

  return {
    preferences,
    palette,
    isDark,
    biometricAvailable,
    biometricEnabled,
    notificationPermission,
    permissionBadgeLabel,
    statusMessage,
    errorMessage,
    integrityReport,
    runningDiagnostics,
    setThemeMode,
    setLargeText,
    setReduceMotion,
    setMaskNotifications,
    handleToggleBiometrics,
    handleRequestNotifications,
    handleOpenSystemSettings,
    handleRunIntegrityCheck,
    handleReconcileReminders,
    handleResetApp,
    openBackupRestore: () => router.push('/settings/backup'),
    lockNow,
    goBackHome,
  };
}
