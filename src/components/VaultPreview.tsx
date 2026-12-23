import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getInitial } from '../logic/vault/useVault';
import type { VaultItemSummary } from '../logic/vault/vaultRepository';
import type { VaultProps } from '../screens/VaultScreen';
import { AppIcon } from './AppIcon';
import { VaultDeleteDialog } from './VaultDeleteDialog';

export function VaultPreview({ vault, styles, palette }: VaultProps) {
  const [deleteTarget, setDeleteTarget] = useState<VaultItemSummary | null>(
    null
  );

  const isPreviewRevealed =
    Boolean(vault.previewItem) &&
    vault.revealed?.id === vault.previewItem?.id;

  return (
    <>
      <Modal
        visible={Boolean(vault.previewItem)}
        transparent
        animationType="slide"
        onRequestClose={vault.closePreview}
      >
        <View style={styles.modalOverlay}>
          {vault.previewItem ? (
            <View style={styles.modalCard}>
              <View style={styles.sheetHandle} />

              <View style={styles.modalHeader}>
                <View style={styles.previewProfileRow}>
                  <View
                    style={[
                      styles.avatarTile,
                      vault.previewItem.isFavorite && styles.avatarTileFav,
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarLetter,
                        vault.previewItem.isFavorite && styles.avatarLetterFav,
                      ]}
                    >
                      {getInitial(vault.previewItem.title)}
                    </Text>
                  </View>
                  <View style={styles.modalTitleWrap}>
                    <Text style={styles.modalTitle} numberOfLines={1}>
                      {vault.previewItem.title}
                    </Text>
                    <Text style={styles.modalSubtitle} numberOfLines={1}>
                      {vault.previewItem.username || 'Encrypted login'}
                    </Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close preview"
                  hitSlop={6}
                  onPress={vault.closePreview}
                  style={styles.modalCloseCircle}
                >
                  <AppIcon name="x" color={palette.muted} size={17} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={styles.modalBody}
                keyboardShouldPersistTaps="handled"
              >
                {vault.pendingAction ? (
                  <View style={styles.reauthWrap}>
                    <View style={styles.reauthIconCircle}>
                      <AppIcon name="lock" color={palette.primary} size={20} />
                    </View>
                    <Text style={styles.reauthTitle}>
                      Verify master password
                    </Text>
                    <Text style={styles.reauthSubtitle}>
                      {vault.pendingAction === 'edit'
                        ? 'Enter your master password to edit this login.'
                        : 'Enter your master password to reveal this secret.'}
                    </Text>

                    <TextInput
                      editable={!vault.verifying}
                      accessibilityLabel="Master password"
                      value={vault.reauthPassword}
                      onChangeText={vault.setReauthPassword}
                      placeholder="Master password"
                      placeholderTextColor={palette.muted}
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoFocus
                      style={[styles.modalInput, { width: '100%' }]}
                    />

                    {vault.authError ? (
                      <Text accessibilityRole="alert" style={styles.error}>
                        {vault.authError}
                      </Text>
                    ) : null}

                    <View style={{ flexDirection: 'row', gap: 10, width: '100%', marginTop: 4 }}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={vault.resetAccess}
                        style={styles.secondaryBtn}
                      >
                        <Text style={styles.secondaryBtnText}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        disabled={
                          vault.verifying || vault.busy || !vault.reauthPassword
                        }
                        onPress={() => {
                          void vault.confirmAccess();
                        }}
                        style={({ pressed }) => [
                          styles.primaryBtn,
                          pressed && styles.pressed,
                          (vault.verifying ||
                            vault.busy ||
                            !vault.reauthPassword) &&
                            styles.disabled,
                        ]}
                      >
                        <Text style={styles.primaryBtnText}>Verify</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <>
                    <View style={styles.detailGroup}>
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>
                          Username or email
                        </Text>
                        <Text selectable style={styles.detailValue}>
                          {vault.previewItem.username || '—'}
                        </Text>
                      </View>

                      <View style={[styles.detailRow, styles.detailDivider]}>
                        <View style={styles.detailRowInline}>
                          <View style={{ flex: 1, gap: 3 }}>
                            <Text style={styles.detailLabel}>Password</Text>
                            <Text selectable style={styles.secretValue}>
                              {isPreviewRevealed
                                ? vault.revealed?.payload.secret
                                : '••••••••••'}
                            </Text>
                          </View>

                          <Pressable
                            accessibilityRole="button"
                            onPress={() => {
                              if (!vault.previewItem) return;
                              if (isPreviewRevealed) {
                                vault.resetAccess();
                              } else {
                                vault.openPreview(
                                  vault.previewItem.id,
                                  'reveal'
                                );
                              }
                            }}
                            style={({ pressed }) => [
                              styles.inlineRevealBtn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Text style={styles.inlineRevealText}>
                              {isPreviewRevealed ? 'Hide' : 'Reveal'}
                            </Text>
                          </Pressable>
                        </View>
                      </View>

                      <View style={[styles.detailRow, styles.detailDivider]}>
                        <Text style={styles.detailLabel}>Website</Text>
                        <Text selectable style={styles.detailValue}>
                          {vault.previewItem.url || '—'}
                        </Text>
                      </View>

                      <View style={[styles.detailRow, styles.detailDivider]}>
                        <Text style={styles.detailLabel}>Folder</Text>
                        <Text style={styles.detailValue}>
                          {vault.getFolderName(vault.previewItem.folderId)}
                        </Text>
                      </View>

                      {vault.previewItem.tags.length > 0 ? (
                        <View style={[styles.detailRow, styles.detailDivider]}>
                          <Text style={styles.detailLabel}>Tags</Text>
                          <Text style={styles.detailValue}>
                            {vault.previewItem.tags
                              .map((t) => `#${t}`)
                              .join('  ')}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {vault.previewItem.notes ? (
                      <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Notes</Text>
                        <View style={styles.previewNotesBox}>
                          <Text selectable style={styles.previewNotesText}>
                            {vault.previewItem.notes}
                          </Text>
                        </View>
                      </View>
                    ) : null}

                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        if (vault.previewItem) {
                          setDeleteTarget(vault.previewItem);
                        }
                      }}
                      style={({ pressed }) => [
                        styles.dangerRowBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.dangerTextLabel}>
                        Delete credential
                      </Text>
                    </Pressable>
                  </>
                )}
              </ScrollView>

              {!vault.pendingAction ? (
                <View style={styles.modalFooter}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (!vault.previewItem) return;
                      vault.setMoveFolderItemId(vault.previewItem.id);
                    }}
                    style={({ pressed }) => [
                      styles.secondaryBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.secondaryBtnText}>Move</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (!vault.previewItem) return;
                      vault.openPreview(vault.previewItem.id, 'edit');
                    }}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>Edit credential</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </Modal>

      <VaultDeleteDialog
        item={deleteTarget}
        styles={styles}
        dangerColor={palette.danger}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={(id) => {
          setDeleteTarget(null);
          void vault.removeItem(id);
        }}
      />
    </>
  );
}
