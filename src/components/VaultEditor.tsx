import { useState } from 'react';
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

import type { VaultProps } from '../screens/VaultScreen';
import { AppIcon } from './AppIcon';

export function VaultEditor({ vault, styles, palette }: VaultProps) {
  const [showEditorPassword, setShowEditorPassword] = useState(false);
  const canSave =
    !vault.busy && Boolean(vault.title.trim()) && Boolean(vault.secret.trim());

  return (
    <Modal
      visible={vault.editorOpen}
      transparent
      animationType="slide"
      onRequestClose={vault.closeEditorModal}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalCard}>
          <View style={styles.sheetHandle} />

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {vault.editingId ? 'Edit credential' : 'New credential'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={6}
              onPress={vault.closeEditorModal}
              style={styles.modalCloseCircle}
            >
              <AppIcon name="x" color={palette.muted} size={17} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.modalBody}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Name</Text>
              <TextInput
                accessibilityLabel="Credential name"
                value={vault.title}
                onChangeText={vault.setTitle}
                placeholder="e.g. GitHub"
                placeholderTextColor={palette.muted}
                maxLength={120}
                style={styles.modalInput}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Username or email</Text>
              <TextInput
                accessibilityLabel="Username or email"
                value={vault.username}
                onChangeText={vault.setUsername}
                placeholder="you@example.com"
                placeholderTextColor={palette.muted}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={120}
                style={styles.modalInput}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  accessibilityLabel="Password"
                  value={vault.secret}
                  onChangeText={vault.setSecret}
                  placeholder="Enter password"
                  placeholderTextColor={palette.muted}
                  secureTextEntry={!showEditorPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={500}
                  style={styles.passwordInput}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    showEditorPassword ? 'Hide password' : 'Show password'
                  }
                  onPress={() => setShowEditorPassword((v) => !v)}
                  style={styles.smallActionBtn}
                >
                  <AppIcon
                    name={showEditorPassword ? 'eye-off' : 'eye'}
                    color={palette.muted}
                    size={17}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Generate strong password"
                  onPress={() => {
                    setShowEditorPassword(true);
                    void vault.generateAndFillPassword();
                  }}
                  style={styles.smallActionBtn}
                >
                  <AppIcon name="wand" color={palette.primary} size={17} />
                </Pressable>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Website</Text>
              <TextInput
                accessibilityLabel="Website"
                value={vault.website}
                onChangeText={vault.setWebsite}
                placeholder="https://example.com"
                placeholderTextColor={palette.muted}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={200}
                style={styles.modalInput}
              />
            </View>

            <View style={styles.folderFavRow}>
              <View style={styles.folderPickerWrap}>
                <Text style={styles.fieldLabel}>Folder</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                >
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => vault.setFolderId(null)}
                    style={[
                      styles.folderChip,
                      vault.folderId === null && styles.folderChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tagChipText,
                        vault.folderId === null && styles.tagChipTextActive,
                      ]}
                    >
                      None
                    </Text>
                  </Pressable>
                  {vault.folders.map((folder) => {
                    const active = vault.folderId === folder.id;
                    return (
                      <Pressable
                        key={folder.id}
                        accessibilityRole="button"
                        onPress={() => vault.setFolderId(folder.id)}
                        style={[
                          styles.folderChip,
                          active && styles.folderChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.tagChipText,
                            active && styles.tagChipTextActive,
                          ]}
                        >
                          {folder.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={{ gap: 6, alignItems: 'center' }}>
                <Text style={styles.fieldLabel}>Favorite</Text>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: vault.isFavorite }}
                  onPress={() => vault.setIsFavorite(!vault.isFavorite)}
                  style={[
                    styles.favToggleBox,
                    vault.isFavorite && styles.favToggleBoxActive,
                  ]}
                >
                  <AppIcon
                    name="favorites"
                    color={vault.isFavorite ? '#FFFFFF' : palette.muted}
                    size={17}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Notes</Text>
              <TextInput
                accessibilityLabel="Notes"
                value={vault.notes}
                onChangeText={vault.setNotes}
                placeholder="Recovery hints or context (optional)"
                placeholderTextColor={palette.muted}
                multiline
                maxLength={400}
                style={[styles.modalInput, styles.modalTextarea]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Tags</Text>
              <TextInput
                accessibilityLabel="Tags"
                value={vault.tagsText}
                onChangeText={vault.setTagsText}
                placeholder="dev, finance (max 5)"
                placeholderTextColor={palette.muted}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={120}
                style={styles.modalInput}
              />
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <Pressable
              accessibilityRole="button"
              onPress={vault.closeEditorModal}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!canSave}
              onPress={() => {
                void vault.saveCredential();
              }}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.pressed,
                !canSave && styles.disabled,
              ]}
            >
              <Text style={styles.primaryBtnText}>
                {vault.busy
                  ? 'Saving…'
                  : vault.editingId
                    ? 'Save changes'
                    : 'Save credential'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
