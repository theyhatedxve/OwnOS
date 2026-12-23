import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Folder, KeyRound, MoreVertical, StickyNote } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { FavoriteCategory, useFavorites } from '../logic/favorites/useFavorites';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

type FavoritesVM = ReturnType<typeof useFavorites>;

type RowItem = {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  tintBg: string;
  onOpen: () => void;
  onMenu: () => void;
};

export function FavoritesCollection({
  category,
  viewMode,
  vm,
}: {
  category: FavoriteCategory;
  viewMode: 'grid' | 'list';
  vm: FavoritesVM;
}) {
  const { palette, isDark, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const items: RowItem[] =
    category === 'folders'
      ? vm.favoriteFolders.map((folder) => {
          const scopeLabel = folder.scope === 'passwords' ? 'Passwords' : 'Notes';
          const itemsLabel = folder.itemCount === 1 ? '1 item' : `${folder.itemCount} items`;
          return {
            id: folder.id,
            title: folder.name,
            subtitle: `${scopeLabel} · ${itemsLabel}`,
            color: folder.colorHex,
            tintBg: `${folder.colorHex}20`,
            onOpen: () => vm.openFolder(folder),
            onMenu: () => vm.setMenuFolder(folder),
          };
        })
      : category === 'passwords'
        ? vm.favoritePasswords.map((cred) => ({
            id: cred.id,
            title: cred.title,
            subtitle: cred.username || cred.url || 'Vault credential',
            color: palette.primary,
            tintBg: isDark ? '#2A1D42' : '#F2EAFF',
            onOpen: vm.openPassword,
            onMenu: () => vm.setMenuPassword(cred),
          }))
        : vm.favoriteNotes.map((note) => ({
            id: note.id,
            title: note.title || 'Untitled note',
            subtitle:
              note.folderName ||
              note.body.replace(/\s+/g, ' ').trim().slice(0, 40) ||
              'Note',
            color: isDark ? '#60A5FA' : '#2563EB',
            tintBg: isDark ? '#172554' : '#EFF6FF',
            onOpen: () => vm.openNote(note.id),
            onMenu: () => vm.setMenuNote(note),
          }));

  function renderIcon(color: string, iconSize: number) {
    if (category === 'folders') return <Folder size={iconSize} color={color} strokeWidth={2.1} />;
    if (category === 'passwords') return <KeyRound size={iconSize} color={color} strokeWidth={2.1} />;
    return <StickyNote size={iconSize} color={color} strokeWidth={2.1} />;
  }

  if (viewMode === 'grid') {
    return (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.gridWrap}>
        {items.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={item.onOpen}
            style={({ pressed }) => [
              styles.gridCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.gridTop}>
              <View style={[styles.iconBox, { backgroundColor: item.tintBg }]}>
                {renderIcon(item.color, 18)}
              </View>
              <Pressable hitSlop={8} onPress={item.onMenu} style={styles.moreBtn}>
                <MoreVertical size={17} color={palette.muted} />
              </Pressable>
            </View>
            <View style={styles.cardCopy}>
              <Text style={[styles.title, { color: palette.text, fontSize: size(14) }]} numberOfLines={1}>
                {item.title}
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.subtitle, { color: palette.muted, fontSize: size(12) }]} numberOfLines={1}>
                  {item.subtitle}
                </Text>
                <AppIcon name="favorites" size={11} color="#F59E0B" />
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    );
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
      <View style={[styles.listSurface, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {items.map((item, idx) => (
          <View key={item.id}>
            {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
            <Pressable
              accessibilityRole="button"
              onPress={item.onOpen}
              style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}
            >
              <View style={[styles.iconBox, { backgroundColor: item.tintBg }]}>
                {renderIcon(item.color, 18)}
              </View>
              <View style={styles.listBody}>
                <Text style={[styles.title, { color: palette.text, fontSize: size(15) }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <View style={styles.metaRow}>
                  <Text style={[styles.subtitle, { color: palette.muted, fontSize: size(12) }]} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                  <AppIcon name="favorites" size={11} color="#F59E0B" />
                </View>
              </View>
              <Pressable hitSlop={8} onPress={item.onMenu} style={styles.moreBtn}>
                <MoreVertical size={17} color={palette.muted} />
              </Pressable>
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 32 },
  gridCard: {
    width: '48.4%', borderRadius: 18, borderWidth: StyleSheet.hairlineWidth,
    padding: 14, gap: 14,
  },
  gridTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardCopy: { gap: 3 },
  listContent: { paddingBottom: 32 },
  listSurface: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  listBody: { flex: 1, gap: 2 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 64 },
  iconBox: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  moreBtn: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  subtitle: { flexShrink: 1, fontWeight: '500' },
  pressed: { opacity: 0.72 },
});
