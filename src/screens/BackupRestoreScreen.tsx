import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { useBackupRestore } from '../logic/backup/useBackupRestore';
import { formatShortDate } from '../logic/utils/id';
import { getBackupStyles } from '../styles/backup.styles';

export function BackupRestoreScreen() {
  const {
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
    goBackToSettings,
  } = useBackupRestore();

  const styles = getBackupStyles(palette, preferences.largeText);
  const counts = validatedSession?.preview.tableCounts ?? {};

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Settings"
            onPress={goBackToSettings}
            style={styles.backButton}
          >
            <Text style={styles.backButtonLabel}>← Back</Text>
          </Pressable>

          <Text accessibilityRole="header" style={styles.topBarTitle}>
            Backup & Restore
          </Text>

          <View style={styles.topBarSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {statusMessage ? (
            <View style={styles.infoBanner} accessibilityLiveRegion="polite">
              <Text style={styles.infoBannerText}>{statusMessage}</Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.sectionCard}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Export Encrypted Backup
            </Text>
            <Text style={styles.hintText}>
              Creates an AES-256-GCM encrypted archive of your Phase 1 data.
              This passphrase is never stored — keep it safe.
            </Text>

            <Text style={styles.fieldLabel}>Backup passphrase</Text>
            <TextInput
              accessibilityLabel="Backup passphrase"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isExporting}
              onChangeText={setExportPassphrase}
              placeholder="At least 8 characters"
              placeholderTextColor={palette.muted}
              secureTextEntry
              style={styles.textInput}
              value={exportPassphrase}
            />

            <Text style={styles.fieldLabel}>Confirm passphrase</Text>
            <TextInput
              accessibilityLabel="Confirm backup passphrase"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isExporting}
              onChangeText={setExportConfirm}
              placeholder="Re-enter backup passphrase"
              placeholderTextColor={palette.muted}
              secureTextEntry
              style={styles.textInput}
              value={exportConfirm}
            />

            <AppButton
              disabled={isExporting}
              onPress={handleExportBackup}
              title={
                isExporting
                  ? 'Encrypting backup...'
                  : 'Create Encrypted Backup'
              }
            />

            {exportedJson ? (
              <View style={styles.previewCard}>
                <Text style={styles.previewTitle}>
                  Ready: {exportedName || 'Encrypted Archive'}
                </Text>
                <TextInput
                  accessibilityLabel="Exported encrypted JSON archive"
                  editable={false}
                  multiline
                  selectTextOnFocus
                  style={[styles.textInput, styles.archiveBox]}
                  value={exportedJson}
                />

                <View style={styles.buttonRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleShareExport}
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonLabel}>
                      Share / Save
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    onPress={handleUseExportInRestore}
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonLabel}>
                      Copy to Restore
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.sectionCard}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Preview & Restore Backup
            </Text>
            <Text style={styles.hintText}>
              Paste an encrypted backup JSON and enter its passphrase. Nothing
              is overwritten until you confirm the verified preview.
            </Text>

            <Text style={styles.fieldLabel}>Encrypted archive JSON</Text>
            <TextInput
              accessibilityLabel="Paste encrypted backup JSON"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isPreviewing && !isRestoring}
              multiline
              onChangeText={(text) => {
                setImportJson(text);
              }}
              placeholder='Paste {"formatVersion":1, ...} here'
              placeholderTextColor={palette.muted}
              style={[styles.textInput, styles.archiveBox]}
              value={importJson}
            />

            <Text style={styles.fieldLabel}>Backup passphrase</Text>
            <TextInput
              accessibilityLabel="Restore passphrase"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isPreviewing && !isRestoring}
              onChangeText={setImportPassphrase}
              placeholder="Enter archive passphrase"
              placeholderTextColor={palette.muted}
              secureTextEntry
              style={styles.textInput}
              value={importPassphrase}
            />

            <AppButton
              disabled={isPreviewing || isRestoring}
              onPress={handlePreviewImport}
              title={
                isPreviewing
                  ? 'Verifying archive...'
                  : 'Decrypt & Preview Backup'
              }
            />

            {validatedSession ? (
              <View style={styles.previewCard}>
                <Text style={styles.previewTitle}>
                  Verified Restore Preview
                </Text>
                <Text style={styles.previewLine}>
                  Exported: {formatShortDate(validatedSession.preview.exportedAt)}
                </Text>
                <Text style={styles.previewLine}>
                  Format v{validatedSession.preview.formatVersion} · Schema v
                  {validatedSession.preview.schemaVersion}
                </Text>
                <Text style={styles.previewLine}>
                  Notes: {counts.notes ?? 0} · Tasks: {counts.tasks ?? 0} (
                  {counts.task_checklist_items ?? 0} steps)
                </Text>
                <Text style={styles.previewLine}>
                  Calendar events: {counts.calendar_events ?? 0} · Folders:{' '}
                  {counts.folders ?? 0} · Links: {counts.record_links ?? 0}
                </Text>

                <View style={styles.buttonRow}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isRestoring}
                    onPress={handleCancelPreview}
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonLabel}>Cancel</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    disabled={isRestoring}
                    onPress={handleConfirmRestore}
                    style={styles.dangerButton}
                  >
                    <Text style={styles.dangerButtonLabel}>
                      {isRestoring ? 'Restoring...' : 'Confirm & Restore'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>

          <View style={styles.sectionCard}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Backup & Restore History
            </Text>

            {backupHistory.length === 0 && restoreHistory.length === 0 ? (
              <Text style={styles.hintText}>
                No manual exports or restores recorded yet.
              </Text>
            ) : (
              <>
                {backupHistory.map((entry) => (
                  <View key={`b-${entry.id}`} style={styles.historyRow}>
                    <View style={styles.historyTextWrap}>
                      <Text style={styles.historyTitle}>
                        Export · {entry.displayName}
                      </Text>
                      <Text style={styles.historyDate}>
                        {formatShortDate(entry.createdAt)}
                        {entry.fileSizeBytes !== null
                          ? ` · ${entry.fileSizeBytes} bytes`
                          : ''}
                      </Text>
                    </View>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusBadgeText}>{entry.result}</Text>
                    </View>
                  </View>
                ))}

                {restoreHistory.map((entry) => (
                  <View key={`r-${entry.id}`} style={styles.historyRow}>
                    <View style={styles.historyTextWrap}>
                      <Text style={styles.historyTitle}>
                        Restore · #{entry.backupHash}
                      </Text>
                      <Text style={styles.historyDate}>
                        {formatShortDate(entry.createdAt)}
                      </Text>
                    </View>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusBadgeText}>{entry.result}</Text>
                    </View>
                  </View>
                ))}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
