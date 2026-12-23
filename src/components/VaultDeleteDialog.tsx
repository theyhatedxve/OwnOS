import { Modal, Pressable, Text, View } from 'react-native';

import type { VaultItemSummary } from '../logic/vault/vaultRepository';
import type { VaultProps } from '../screens/VaultScreen';
import { AppIcon } from './AppIcon';

export type VaultDeleteDialogProps = {
  item: VaultItemSummary | null;
  styles: VaultProps['styles'];
  dangerColor: string;
  onCancel: () => void;
  onConfirm: (id: string) => void;
};

export function VaultDeleteDialog({
  item,
  styles,
  dangerColor,
  onCancel,
  onConfirm,
}: VaultDeleteDialogProps) {
  return (
    <Modal
      visible={Boolean(item)}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.confirmOverlay}>
        {item ? (
          <View style={styles.confirmCard}>
            <View style={styles.confirmIconCircle}>
              <AppIcon name="trash" color={dangerColor} size={22} />
            </View>

            <Text style={styles.confirmTitle} numberOfLines={2}>
              Delete {item.title}?
            </Text>
            <Text style={styles.confirmBody}>
              This permanently removes the login from your local vault.
            </Text>

            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.confirmCancelBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => onConfirm(item.id)}
                style={({ pressed }) => [
                  styles.confirmDeleteBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.confirmDeleteText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
