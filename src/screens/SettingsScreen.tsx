import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '../components/AppIcon';
import { SettingsAboutSection } from '../components/SettingsAboutSection';
import { SettingsAccountSection } from '../components/SettingsAccountSection';
import { SettingsAppearanceSection } from '../components/SettingsAppearanceSection';
import { SettingsDataSection } from '../components/SettingsDataSection';
import { SettingsHub } from '../components/SettingsHub';
import { SettingsSecuritySection } from '../components/SettingsSecuritySection';
import { usePreferences } from '../context/PreferencesContext';
import { useSettingsForms } from '../logic/settings/useSettingsForms';
import { UPDATE_REPOSITORY } from '../logic/updates/githubUpdater';
import { VAULT_CSV_TEMPLATE } from '../logic/vault/vaultCsv';
import { getSettingsStyles } from '../styles/settings.styles';

export type SettingsSection =
  | 'account'
  | 'appearance'
  | 'security'
  | 'data'
  | 'about';

const SECTION_META: Record<
  SettingsSection,
  { title: string; subtitle: string; icon: AppIconName }
> = {
  account: {
    title: 'Account',
    subtitle: 'Profile picture and display name on this device.',
    icon: 'home',
  },
  appearance: {
    title: 'Appearance',
    subtitle: 'Theme, accent color, font size, and website icons.',
    icon: 'sun',
  },
  security: {
    title: 'Security',
    subtitle: 'Auto-lock, clipboard safety, recovery code, and master password.',
    icon: 'shield-check',
  },
  data: {
    title: 'Data',
    subtitle: 'Encrypted backup, CSV tools, and vault reset.',
    icon: 'download',
  },
  about: {
    title: 'About',
    subtitle: 'Version, developer, and project information.',
    icon: 'notes',
  },
};

export function SettingsScreen({ section }: { section?: SettingsSection } = {}) {
  const { isDark } = usePreferences();
  const {
    preferences,
    palette,
    biometricAvailable,
    biometricEnabled,
    setThemeMode,
    setMaskNotifications,
    handleToggleBiometrics,
    openBackupRestore,
    lockNow,
    goBackHome,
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
  } = useSettingsForms();
  const styles = getSettingsStyles(palette, preferences.largeText, isDark);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const repoUrl = UPDATE_REPOSITORY ? 'https://github.com/' + UPDATE_REPOSITORY : null;
  const activeTab = section ?? null;

  function handleBackPress() {
    if (section) {
      if (router.canGoBack()) router.back();
      else router.replace('/settings');
      return;
    }
    goBackHome();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={section ? 'Back to Settings' : 'Back to Home'}
          onPress={handleBackPress}
          style={({ pressed }) => [
            styles.backIconButton,
            pressed && styles.pressed,
          ]}
        >
          <AppIcon name="arrow-left" color={palette.text} size={20} />
        </Pressable>

        <View style={styles.headerTitleWrap}>
          <Text accessibilityRole="header" style={styles.headerTitle}>
            {section ? SECTION_META[section].title : 'Settings'}
          </Text>
          {section ? (
            <Text style={styles.headerSubtitle}>
              {SECTION_META[section].subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {displayBannerStatus ? (
          <View style={styles.infoBanner}>
            <Text style={styles.infoBannerText}>{displayBannerStatus}</Text>
          </View>
        ) : null}

        {displayBannerError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{displayBannerError}</Text>
          </View>
        ) : null}

        {/* MAIN SETTINGS HUB */}
        {!activeTab ? (
          <SettingsHub appVersion={appVersion} onLockNow={lockNow} />
        ) : null}

        {/* 1. ACCOUNT */}
        {activeTab === 'account' ? (
          <SettingsAccountSection
            nameDraft={nameDraft}
            onChangeNameDraft={setNameDraft}
            onPickPhoto={() => void handlePickAvatarPhoto()}
            onRemovePhoto={() => void handleRemoveAvatarPhoto()}
            onSaveName={() => void handleSaveDisplayName()}
          />
        ) : null}

        {/* 2. APPEARANCE */}
        {activeTab === 'appearance' ? (
          <SettingsAppearanceSection
            onSetThemeMode={(mode) => void setThemeMode(mode)}
          />
        ) : null}

        {/* 3. SECURITY */}
        {activeTab === 'security' ? (
          <SettingsSecuritySection
            biometricAvailable={biometricAvailable}
            biometricEnabled={biometricEnabled}
            securityBusy={securityBusy}
            recoveryPassword={recoveryPassword}
            generatedRecovery={generatedRecovery}
            currentPassword={currentPassword}
            newPassword={newPassword}
            confirmPassword={confirmPassword}
            onChangeRecoveryPassword={setRecoveryPassword}
            onChangeCurrentPassword={setCurrentPassword}
            onChangeNewPassword={setNewPassword}
            onChangeConfirmPassword={setConfirmPassword}
            onToggleBiometrics={handleToggleBiometrics}
            onSetMaskNotifications={setMaskNotifications}
            onRegenerateRecovery={() => void handleRegenerateRecovery()}
            onChangeMasterPassword={() => void handleChangeMasterPassword()}
            onLockNow={lockNow}
          />
        ) : null}

        {/* 4. DATA */}
        {activeTab === 'data' ? (
          <SettingsDataSection
            onOpenBackupRestore={openBackupRestore}
            onExportCsv={() => void handleExportCsv()}
            onShareTemplate={() => void handleShareTemplate()}
            onOpenImportCsv={() => setCsvModalOpen(true)}
            onResetVault={confirmResetVault}
          />
        ) : null}

        {/* 5. ABOUT */}
        {activeTab === 'about' ? (
          <SettingsAboutSection appVersion={appVersion} repoUrl={repoUrl} />
        ) : null}
      </ScrollView>

      {/* CSV Import Pop-Up Modal */}
      <Modal
        visible={csvModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCsvModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Import CSV credentials</Text>
              <Pressable onPress={() => setCsvModalOpen(false)}>
                <AppIcon name="x" size={18} color={palette.muted} />
              </Pressable>
            </View>
            <Text style={styles.rowSub}>
              Format: title,username,password,url,notes,tags
            </Text>
            <TextInput
              value={csvText}
              onChangeText={setCsvText}
              placeholder={VAULT_CSV_TEMPLATE}
              placeholderTextColor={palette.muted}
              multiline
              style={styles.multilineInput}
            />
            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setCsvModalOpen(false)}
                style={[styles.secondaryBtn, { flex: 1 }]}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={csvBusy}
                onPress={() => void handleImportCsv()}
                style={[styles.primaryBtn, { flex: 1 }]}
              >
                <Text style={styles.primaryBtnText}>
                  {csvBusy ? 'Importing...' : 'Import'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
