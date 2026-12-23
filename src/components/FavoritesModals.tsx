import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { useFavorites } from '../logic/favorites/useFavorites';
import { FOLDER_COLOR_PALETTE } from '../logic/folders/folderLogic';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

type FavoritesVM = ReturnType<typeof useFavorites>;

export function FavoritesModals({ vm }: { vm: FavoritesVM }) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  return (
    <>
      {/* Folder Actions */}
      <Modal visible={vm.menuFolder !== null} transparent animationType="fade" onRequestClose={() => vm.setMenuFolder(null)}>
        <Pressable style={styles.backdrop} onPress={() => vm.setMenuFolder(null)}>
          <Pressable style={[styles.sheet, { backgroundColor: palette.surface }]} onPress={() => undefined}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
            <Text style={[styles.title, { color: palette.text, fontSize: size(16) }]} numberOfLines={1}>
              {vm.menuFolder?.name}
            </Text>
            {vm.menuFolder ? (
              <View style={[styles.menuCard, { backgroundColor: softBg }]}>
                <Pressable onPress={() => vm.openFolder(vm.menuFolder!)} style={styles.menuRow}>
                  <AppIcon name="folders" size={18} color={palette.primary} />
                  <Text style={[styles.menuText, { color: palette.text, fontSize: size(14) }]}>Open folder</Text>
                </Pressable>
                <View style={[styles.divider, { borderTopColor: palette.border }]} />
                <Pressable onPress={() => vm.openRenameFolder(vm.menuFolder!)} style={styles.menuRow}>
                  <AppIcon name="pencil" size={17} color={palette.primary} />
                  <Text style={[styles.menuText, { color: palette.text, fontSize: size(14) }]}>Rename folder</Text>
                </Pressable>
                <View style={[styles.divider, { borderTopColor: palette.border }]} />
                <Pressable onPress={() => vm.openColorFolder(vm.menuFolder!)} style={styles.menuRow}>
                  <View style={[styles.colorDot, { backgroundColor: vm.menuFolder.colorHex }]} />
                  <Text style={[styles.menuText, { color: palette.text, fontSize: size(14) }]}>Folder color</Text>
                </Pressable>
                <View style={[styles.divider, { borderTopColor: palette.border }]} />
                <Pressable onPress={() => void vm.removeFavorite('folder', vm.menuFolder!.id)} style={styles.menuRow}>
                  <AppIcon name="favorites" size={17} color={palette.danger} />
                  <Text style={[styles.menuText, { color: palette.danger, fontSize: size(14) }]}>Remove from favorites</Text>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Password Actions */}
      <Modal visible={vm.menuPassword !== null} transparent animationType="fade" onRequestClose={() => vm.setMenuPassword(null)}>
        <Pressable style={styles.backdrop} onPress={() => vm.setMenuPassword(null)}>
          <Pressable style={[styles.sheet, { backgroundColor: palette.surface }]} onPress={() => undefined}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
            <Text style={[styles.title, { color: palette.text, fontSize: size(16) }]} numberOfLines={1}>
              {vm.menuPassword?.title}
            </Text>
            {vm.menuPassword ? (
              <View style={[styles.menuCard, { backgroundColor: softBg }]}>
                <Pressable onPress={vm.openPassword} style={styles.menuRow}>
                  <AppIcon name="key-round" size={18} color={palette.primary} />
                  <Text style={[styles.menuText, { color: palette.text, fontSize: size(14) }]}>Open in Vault</Text>
                </Pressable>
                <View style={[styles.divider, { borderTopColor: palette.border }]} />
                <Pressable onPress={() => void vm.removeFavorite('vault_item', vm.menuPassword!.id)} style={styles.menuRow}>
                  <AppIcon name="favorites" size={17} color={palette.danger} />
                  <Text style={[styles.menuText, { color: palette.danger, fontSize: size(14) }]}>Remove from favorites</Text>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Note Actions */}
      <Modal visible={vm.menuNote !== null} transparent animationType="fade" onRequestClose={() => vm.setMenuNote(null)}>
        <Pressable style={styles.backdrop} onPress={() => vm.setMenuNote(null)}>
          <Pressable style={[styles.sheet, { backgroundColor: palette.surface }]} onPress={() => undefined}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
            <Text style={[styles.title, { color: palette.text, fontSize: size(16) }]} numberOfLines={1}>
              {vm.menuNote?.title || 'Untitled note'}
            </Text>
            {vm.menuNote ? (
              <View style={[styles.menuCard, { backgroundColor: softBg }]}>
                <Pressable onPress={() => vm.openNote(vm.menuNote!.id)} style={styles.menuRow}>
                  <AppIcon name="notes" size={18} color={palette.primary} />
                  <Text style={[styles.menuText, { color: palette.text, fontSize: size(14) }]}>Open note</Text>
                </Pressable>
                <View style={[styles.divider, { borderTopColor: palette.border }]} />
                <Pressable onPress={() => void vm.removeFavorite('note', vm.menuNote!.id)} style={styles.menuRow}>
                  <AppIcon name="favorites" size={17} color={palette.danger} />
                  <Text style={[styles.menuText, { color: palette.danger, fontSize: size(14) }]}>Remove from favorites</Text>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Rename Folder */}
      <Modal visible={vm.renameTarget !== null} transparent animationType="slide" onRequestClose={() => vm.setRenameTarget(null)}>
        <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
            <Text style={[styles.title, { color: palette.text, fontSize: size(17) }]}>Rename folder</Text>
            <View style={styles.body}>
              <TextInput
                value={vm.renameDraft}
                onChangeText={vm.setRenameDraft}
                placeholder="Folder name"
                placeholderTextColor={palette.muted}
                style={[styles.input, { backgroundColor: softBg, color: palette.text, fontSize: size(15) }]}
                autoFocus
                maxLength={120}
              />
            </View>
            <View style={[styles.footer, { borderTopColor: palette.border }]}>
              <Pressable onPress={() => vm.setRenameTarget(null)} style={[styles.secondaryBtn, { backgroundColor: softBg }]}>
                <Text style={[styles.secondaryText, { color: palette.text, fontSize: size(14) }]}>Cancel</Text>
              </Pressable>
              <Pressable onPress={() => void vm.saveRenameFolder()} style={[styles.primaryBtn, { backgroundColor: palette.primary }]}>
                <Text style={[styles.primaryText, { fontSize: size(14) }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Folder Color Picker */}
      <Modal visible={vm.colorTarget !== null} transparent animationType="slide" onRequestClose={() => vm.setColorTarget(null)}>
        <Pressable style={styles.backdrop} onPress={() => vm.setColorTarget(null)}>
          <Pressable style={[styles.sheet, { backgroundColor: palette.surface }]} onPress={() => undefined}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
            <Text style={[styles.title, { color: palette.text, fontSize: size(17) }]}>Folder color</Text>
            <View style={styles.colorGrid}>
              {FOLDER_COLOR_PALETTE.map((hex) => {
                const selected = vm.colorTarget?.colorHex === hex;
                return (
                  <Pressable
                    key={hex}
                    onPress={() => void vm.saveFolderColor(hex)}
                    style={[styles.colorCircle, { backgroundColor: hex }, selected && styles.colorSelected]}
                  >
                    {selected ? <AppIcon name="check" size={16} color="#FFFFFF" /> : null}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(19, 10, 34, 0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 12 },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, marginTop: 10 },
  title: { fontWeight: '800', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
  menuCard: { marginHorizontal: 16, marginBottom: 8, borderRadius: 16, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 50 },
  menuText: { fontWeight: '600' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 44 },
  colorDot: { width: 18, height: 18, borderRadius: 9 },
  body: { paddingHorizontal: 16, paddingBottom: 14 },
  input: { borderRadius: 12, paddingHorizontal: 14, minHeight: 48, fontWeight: '600' },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  secondaryBtn: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontWeight: '700' },
  primaryBtn: { flex: 1.4, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '800' },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, paddingBottom: 18, paddingTop: 4 },
  colorCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  colorSelected: { borderWidth: 3, borderColor: '#FFFFFF' },
});
