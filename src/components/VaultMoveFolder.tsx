import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import type { VaultProps } from '../screens/VaultScreen';
import { AppIcon } from './AppIcon';

export function VaultMoveFolder({ vault, styles, palette }: VaultProps) {
  return (
    <Modal
      visible={Boolean(vault.moveFolderItem)}
      transparent
      animationType="slide"
      onRequestClose={() => vault.setMoveFolderItemId(null)}
    >
      <View style={styles.modalOverlay}>
        {vault.moveFolderItem ? (
          <View style={styles.modalCard}>
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View style={styles.modalTitleWrap}>
                <Text style={styles.modalTitle}>Move to folder</Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>
                  {vault.moveFolderItem.title}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close move to folder"
                hitSlop={6}
                onPress={() => vault.setMoveFolderItemId(null)}
                style={styles.modalCloseCircle}
              >
                <AppIcon name="x" color={palette.muted} size={17} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <View style={styles.detailGroup}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void vault.handleMoveToFolder(null);
                  }}
                  style={[
                    styles.folderOptionRow,
                    vault.moveFolderItem.folderId === null &&
                      styles.folderOptionRowActive,
                  ]}
                >
                  <View style={styles.folderOptionLeft}>
                    <AppIcon
                      name="folders"
                      color={
                        vault.moveFolderItem.folderId === null
                          ? palette.primary
                          : palette.muted
                      }
                      size={18}
                    />
                    <Text
                      style={[
                        styles.folderOptionLabel,
                        vault.moveFolderItem.folderId === null &&
                          styles.folderOptionLabelActive,
                      ]}
                    >
                      No folder
                    </Text>
                  </View>
                  {vault.moveFolderItem.folderId === null ? (
                    <AppIcon name="check" color={palette.primary} size={18} />
                  ) : null}
                </Pressable>

                {vault.folders.map((folder) => {
                  const selected = vault.moveFolderItem?.folderId === folder.id;
                  return (
                    <Pressable
                      key={folder.id}
                      accessibilityRole="button"
                      onPress={() => {
                        void vault.handleMoveToFolder(folder.id);
                      }}
                      style={[
                        styles.folderOptionRow,
                        styles.detailDivider,
                        selected && styles.folderOptionRowActive,
                      ]}
                    >
                      <View style={styles.folderOptionLeft}>
                        <AppIcon
                          name="folders"
                          color={selected ? palette.primary : palette.muted}
                          size={18}
                        />
                        <Text
                          style={[
                            styles.folderOptionLabel,
                            selected && styles.folderOptionLabelActive,
                          ]}
                        >
                          {folder.name}
                        </Text>
                      </View>
                      {selected ? (
                        <AppIcon
                          name="check"
                          color={palette.primary}
                          size={18}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
