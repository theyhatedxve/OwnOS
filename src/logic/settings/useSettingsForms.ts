import * as FileSystem from 'expo-file-system/legacy';
import { useState } from 'react';
import { Alert, Share } from 'react-native';

import { usePreferences } from '../../context/PreferencesContext';
import { changeMasterPassword, regenerateRecoveryCode } from '../auth/authService';
import { useSettings } from './useSettings';
import { exportVaultToCsv, importVaultFromCsv, VAULT_CSV_TEMPLATE } from '../vault/vaultCsv';
import { computeInitials } from './profileDefaults';

export function useSettingsForms() {
  const { updatePreferences } = usePreferences();
  const settings = useSettings();
  const { preferences, handleResetApp, statusMessage, errorMessage } = settings;
  const [localStatus, setLocalStatus] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  // Account
  const [nameDraft, setNameDraft] = useState(preferences.displayName);

  // Security forms
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [generatedRecovery, setGeneratedRecovery] = useState<string | null>(
    null
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [securityBusy, setSecurityBusy] = useState(false);

  // CSV Import Modal
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvBusy, setCsvBusy] = useState(false);

  function showOk(msg: string) {
    setLocalError(null);
    setLocalStatus(msg);
  }

  function showErr(msg: string) {
    setLocalStatus(null);
    setLocalError(msg);
  }

  async function handleSaveDisplayName() {
    const clean = nameDraft.trim() || 'OwnOS User';
    await updatePreferences({
      displayName: clean,
      avatarInitials: computeInitials(clean),
    });
    showOk('Profile updated on this device.');
  }

  async function handlePickAvatarPhoto() {
    try {
      // Dynamic require so app stays crash-free before expo-image-picker native rebuild
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const ImagePicker = require('expo-image-picker') as {
        requestMediaLibraryPermissionsAsync: () => Promise<{
          granted: boolean;
        }>;
        launchImageLibraryAsync: (opts: {
          mediaTypes?: string[];
          allowsEditing?: boolean;
          aspect?: [number, number];
          quality?: number;
        }) => Promise<{
          canceled: boolean;
          assets?: { uri: string }[];
        }>;
      };

      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showErr('Allow photo library permission to choose a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      const sourceUri = result.assets[0].uri;
      const destUri = `${FileSystem.documentDirectory ?? ''}profile-avatar-${Date.now()}.jpg`;
      let savedUri = sourceUri;
      if (FileSystem.documentDirectory) {
        await FileSystem.copyAsync({ from: sourceUri, to: destUri });
        savedUri = destUri;
      }

      await updatePreferences({ avatarUri: savedUri });
      showOk('Profile picture updated on this device.');
    } catch {
      showErr(
        'Install expo-image-picker and rebuild Android to pick photos from gallery.'
      );
    }
  }

  async function handleRemoveAvatarPhoto() {
    await updatePreferences({ avatarUri: null });
    showOk('Profile picture removed.');
  }

  async function handleRegenerateRecovery() {
    if (securityBusy) return;
    if (!recoveryPassword.trim()) {
      showErr('Enter your master password to generate a recovery code.');
      return;
    }
    setSecurityBusy(true);
    const res = await regenerateRecoveryCode(recoveryPassword);
    setSecurityBusy(false);
    if (!res.ok) {
      showErr(res.error);
      return;
    }
    setRecoveryPassword('');
    setGeneratedRecovery(res.data);
    showOk('New recovery code generated. Save it somewhere safe.');
  }

  async function handleChangeMasterPassword() {
    if (securityBusy) return;
    if (!currentPassword || !newPassword) {
      showErr('Enter both current and new master passwords.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showErr('New password and confirmation do not match.');
      return;
    }
    setSecurityBusy(true);
    const res = await changeMasterPassword(currentPassword, newPassword);
    setSecurityBusy(false);
    if (!res.ok) {
      showErr(res.error);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showOk('Master password updated successfully.');
  }

  async function handleExportCsv() {
    const res = await exportVaultToCsv();
    if (!res.ok) {
      showErr(res.error);
      return;
    }
    await Share.share({
      title: 'OwnOS Vault CSV Export',
      message: res.data,
    });
  }

  async function handleShareTemplate() {
    await Share.share({
      title: 'OwnOS CSV Template',
      message: VAULT_CSV_TEMPLATE,
    });
  }

  async function handleImportCsv() {
    if (csvBusy) return;
    setCsvBusy(true);
    const res = await importVaultFromCsv(csvText);
    setCsvBusy(false);
    if (!res.ok) {
      showErr(res.error);
      return;
    }
    setCsvModalOpen(false);
    setCsvText('');
    showOk(
      `Imported ${res.data} ${res.data === 1 ? 'credential' : 'credentials'} into Vault.`
    );
  }

  function confirmResetVault() {
    Alert.alert(
      'Reset local vault?',
      'This permanently deletes all local OwnOS data on this device and returns to setup. Export an encrypted backup first.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Vault',
          style: 'destructive',
          onPress: () => {
            void handleResetApp();
          },
        },
      ]
    );
  }

  const displayBannerStatus = localStatus ?? statusMessage;
  const displayBannerError = localError ?? errorMessage;

  return {
    ...settings,
    nameDraft,
    setNameDraft,
    handleSaveDisplayName,
    handlePickAvatarPhoto,
    handleRemoveAvatarPhoto,
    recoveryPassword,
    setRecoveryPassword,
    generatedRecovery,
    securityBusy,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    handleRegenerateRecovery,
    handleChangeMasterPassword,
    confirmResetVault,
    csvModalOpen,
    setCsvModalOpen,
    csvText,
    setCsvText,
    csvBusy,
    handleExportCsv,
    handleShareTemplate,
    handleImportCsv,
    displayBannerStatus,
    displayBannerError,
  };
}
