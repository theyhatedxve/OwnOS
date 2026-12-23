import { Modal, Pressable, Text, View } from 'react-native';

import { FOLDER_COLOR_PALETTE } from '../logic/folders/folderLogic';
import type { useFolders } from '../logic/folders/useFolders';
import type { getFoldersStyles } from '../styles/folders.styles';
import { AppIcon } from './AppIcon';

type FoldersVM = ReturnType<typeof useFolders>;
type FoldersStyles = ReturnType<typeof getFoldersStyles>;

export function FolderColorModal({
  vm,
  styles,
  mutedColor,
}: {
  vm: FoldersVM;
  styles: FoldersStyles;
  mutedColor: string;
}) {
  return (
    <Modal
      visible={vm.colorTarget !== null}
      transparent
      animationType="fade"
      onRequestClose={() => vm.setColorTarget(null)}
    >
      <Pressable
        style={styles.modalBackdrop}
        onPress={() => vm.setColorTarget(null)}
      >
        <Pressable style={styles.modalCard} onPress={() => undefined}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Folder color</Text>
            <Pressable onPress={() => vm.setColorTarget(null)}>
              <AppIcon name="x" size={18} color={mutedColor} />
            </Pressable>
          </View>

          <View style={styles.colorGrid}>
            {FOLDER_COLOR_PALETTE.map((hex) => {
              const selected = vm.colorTarget?.colorHex === hex;
              return (
                <Pressable
                  key={hex}
                  accessibilityRole="button"
                  accessibilityLabel={`Select color ${hex}`}
                  onPress={() => void vm.handleSelectColor(hex)}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: hex },
                    selected && styles.colorCircleSelected,
                  ]}
                >
                  {selected ? (
                    <AppIcon name="check" size={16} color="#FFFFFF" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
