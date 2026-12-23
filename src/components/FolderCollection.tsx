import { Pressable, ScrollView, Text, View } from 'react-native';

import type { useFolders } from '../logic/folders/useFolders';
import type { getFoldersStyles } from '../styles/folders.styles';
import { AppIcon } from './AppIcon';

type FoldersVM = ReturnType<typeof useFolders>;
type FoldersStyles = ReturnType<typeof getFoldersStyles>;

export type FolderCollectionProps = {
  vm: FoldersVM;
  styles: FoldersStyles;
  mutedColor: string;
};

export function FolderCollection({
  vm,
  styles,
  mutedColor,
}: FolderCollectionProps) {
  if (vm.viewMode === 'grid') {
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.gridWrap}
      >
        {vm.folders.map((folder) => {
          const itemText =
            folder.itemCount === 1 ? '1 item' : `${folder.itemCount} items`;
          const tintBg = `${folder.colorHex}1F`;

          return (
            <Pressable
              key={folder.id}
              accessibilityRole="button"
              onPress={() => vm.openFolder(folder)}
              style={({ pressed }) => [
                styles.gridCard,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.gridCardTop}>
                <View
                  style={[styles.colorIconBox, { backgroundColor: tintBg }]}
                >
                  <AppIcon name="folders" size={19} color={folder.colorHex} />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Folder options for ${folder.name}`}
                  hitSlop={6}
                  onPress={() => vm.setMenuFolder(folder)}
                  style={styles.moreBtn}
                >
                  <AppIcon name="more-vertical" size={17} color={mutedColor} />
                </Pressable>
              </View>

              <View>
                <Text style={styles.folderNameText} numberOfLines={1}>
                  {folder.name}
                </Text>
                <View style={styles.folderMetaRow}>
                  <Text style={styles.folderMetaText}>{itemText}</Text>
                  {folder.isFavorite ? (
                    <AppIcon
                      name="favorites"
                      size={12}
                      color={folder.colorHex}
                    />
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContent}
    >
      <View style={styles.listSurface}>
        {vm.folders.map((folder, idx) => {
          const itemText =
            folder.itemCount === 1 ? '1 item' : `${folder.itemCount} items`;
          const tintBg = `${folder.colorHex}1F`;

          return (
            <Pressable
              key={folder.id}
              accessibilityRole="button"
              onPress={() => vm.openFolder(folder)}
              style={({ pressed }) => [
                styles.listCard,
                idx > 0 && styles.listRowDivider,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={[styles.colorIconBox, { backgroundColor: tintBg }]}>
                <AppIcon name="folders" size={19} color={folder.colorHex} />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.folderNameText} numberOfLines={1}>
                  {folder.name}
                </Text>
                <View style={styles.folderMetaRow}>
                  <Text style={styles.folderMetaText}>{itemText}</Text>
                  {folder.isFavorite ? (
                    <AppIcon
                      name="favorites"
                      size={12}
                      color={folder.colorHex}
                    />
                  ) : null}
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Folder options for ${folder.name}`}
                hitSlop={6}
                onPress={() => vm.setMenuFolder(folder)}
                style={styles.moreBtn}
              >
                <AppIcon name="more-vertical" size={17} color={mutedColor} />
              </Pressable>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
