import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Share } from 'react-native';

import { usePreferences } from '../../context/PreferencesContext';
import { MIN_BACKUP_PASSPHRASE_LENGTH } from './backupFormat';
import {
  applyVerifiedRestore,
  exportEncryptedBackupArchive,
  listBackupAndRestoreHistory,
  recordRestoreHistoryEvent,
  validateAndPreviewArchiveJson,
  type BackupHistoryEntry,
  type RestoreHistoryEntry,
  type ValidatedRestoreSession,
} from './backupRepository';

function navigateBackToSettings() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/settings');
  }
}

export function useBackupRestore() {
  const isFocused = useIsFocused();
  const { preferences, palette, reloadPreferences } = usePreferences();

  const [exportPassphrase, setExportPassphrase] = useState('');
  const [exportConfirm, setExportConfirm] = useState('');
  const [exportedJson, setExportedJson] = useState('');
  const [exportedName, setExportedName] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const [importJson, setImportJson] = useState('');
  const [importPassphrase, setImportPassphrase] = useState('');
  const [validatedSession, setValidatedSession] =
    useState<ValidatedRestoreSession | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const [backupHistory, setBackupHistory] = useState<BackupHistoryEntry[]>([]);
  const [restoreHistory, setRestoreHistory] = useState<RestoreHistoryEntry[]>(
    []
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refreshHistory() {
    const result = await listBackupAndRestoreHistory();
    if (result.ok) {
      setBackupHistory(result.data.backups);
      setRestoreHistory(result.data.restores);
    }
  }

  useEffect(() => {
    if (!isFocused) return;
    const t = setTimeout(() => {
      void refreshHistory();
    }, 0);
    return () => clearTimeout(t);
  }, [isFocused]);

  async function handleExportBackup() {
    if (isExporting) return;
    setErrorMessage(null);
    setStatusMessage(null);

    if (exportPassphrase.length < MIN_BACKUP_PASSPHRASE_LENGTH) {
      setErrorMessage(
        `Backup passphrase must be at least ${MIN_BACKUP_PASSPHRASE_LENGTH} characters.`
      );
      return;
    }

    if (exportPassphrase !== exportConfirm) {
      setErrorMessage('Backup passphrases do not match.');
      return;
    }

    setIsExporting(true);
    const result = await exportEncryptedBackupArchive(exportPassphrase);
    setIsExporting(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      await refreshHistory();
      return;
    }

    setExportedJson(result.data.archiveJson);
    setExportedName(result.data.displayName);
    setExportPassphrase('');
    setExportConfirm('');
    setStatusMessage(
      `Encrypted backup "${result.data.displayName}" is ready to share or save.`
    );
    await refreshHistory();
  }

  async function handleShareExport() {
    if (!exportedJson) return;
    try {
      await Share.share({
        title: exportedName || 'OwnOS Encrypted Backup',
        message: exportedJson,
      });
    } catch {
      setErrorMessage('Could not open the Android share sheet.');
    }
  }

  function handleUseExportInRestore() {
    if (!exportedJson) return;
    setImportJson(exportedJson);
    setValidatedSession(null);
    setStatusMessage('Copied encrypted archive into the Restore box below.');
  }

  async function handlePreviewImport() {
    if (isPreviewing) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setValidatedSession(null);

    setIsPreviewing(true);
    const result = await validateAndPreviewArchiveJson(
      importJson,
      importPassphrase
    );
    setIsPreviewing(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      await refreshHistory();
      return;
    }

    setValidatedSession(result.data);
    setImportPassphrase('');
    await refreshHistory();
  }

  async function handleCancelPreview() {
    if (validatedSession) {
      await recordRestoreHistoryEvent(validatedSession.archiveHash, 'cancelled');
    }
    setValidatedSession(null);
    await refreshHistory();
  }

  function handleConfirmRestore() {
    if (!validatedSession || isRestoring) return;

    Alert.alert(
      'Replace local data?',
      'Restoring this encrypted backup will replace your current notes, tasks, calendar events, folders, and preferences on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore Backup',
          style: 'destructive',
          onPress: async () => {
            setIsRestoring(true);
            setErrorMessage(null);

            const result = await applyVerifiedRestore(validatedSession);
            setIsRestoring(false);

            if (!result.ok) {
              setErrorMessage(result.error);
              await refreshHistory();
              return;
            }

            setValidatedSession(null);
            setImportJson('');
            await reloadPreferences();
            await refreshHistory();
            setStatusMessage(
              'Backup restored and database integrity verified.'
            );
          },
        },
      ]
    );
  }

  return {
    preferences,
    palette,
    exportPassphrase,
    setExportPassphrase,
    exportConfirm,
    setExportConfirm,
    exportedJson,
    exportedName,
    isExporting,
    importJson,
    setImportJson,
    importPassphrase,
    setImportPassphrase,
    validatedSession,
    isPreviewing,
    isRestoring,
    backupHistory,
    restoreHistory,
    statusMessage,
    errorMessage,
    handleExportBackup,
    handleShareExport,
    handleUseExportInRestore,
    handlePreviewImport,
    handleCancelPreview,
    handleConfirmRestore,
    goBackToSettings: navigateBackToSettings,
  };
}
