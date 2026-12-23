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
import { Folder } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { useFolders } from '../logic/folders/useFolders';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

const QUICK_COLORS = [
  '#7525D8',
  '#3B82F6',
  '#22C55E',
  '#F59E0B',
  '#F26B3A',
  '#F472B6',
] as const;

type FoldersVM = ReturnType<typeof useFolders>;

export function NewFolderSheet({ vm }: { vm: FoldersVM }) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const accent = vm.newFolderColor || palette.primary;
  const scopeLabel = vm.activeScope === 'passwords' ? 'Passwords' : 'Notes';
  const canCreate = !vm.isSaving && vm.newFolderName.trim().length > 0;

  return (
    <Modal
      visible={vm.createModalOpen}
      transparent
      animationType="slide"
      onRequestClose={() => vm.setCreateModalOpen(false)}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.handle, { backgroundColor: palette.border }]} />

          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={() => vm.setCreateModalOpen(false)}
              style={[styles.circleBtn, { backgroundColor: softBg }]}
            >
              <AppIcon name="x" size={18} color={palette.text} />
            </Pressable>
            <View style={[styles.modePill, { backgroundColor: `${accent}1F` }]}>
              <Text style={[styles.modeText, { color: accent, fontSize: size(13) }]}>
                New Folder
              </Text>
            </View>
            <View style={styles.circleSpacer} />
          </View>

          <View style={styles.body}>
            {/* Live Color Folder Preview */}
            <View style={styles.previewWrap}>
              <View style={[styles.previewBadge, { backgroundColor: `${accent}20` }]}>
                <Folder size={30} color={accent} strokeWidth={2} />
              </View>
              <Text style={[styles.scopeHint, { color: palette.muted, fontSize: size(12) }]}>
                Saved in {scopeLabel}
              </Text>
            </View>

            {/* Folder Name Input */}
            <View style={styles.field}>
              <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
                FOLDER NAME
              </Text>
              <TextInput
                value={vm.newFolderName}
                onChangeText={vm.setNewFolderName}
                placeholder={vm.activeScope === 'passwords' ? 'e.g. Banking, Social' : 'e.g. Work, Journal'}
                placeholderTextColor={palette.muted}
                style={[styles.input, { backgroundColor: softBg, color: palette.text, fontSize: size(16) }]}
                autoFocus
                maxLength={120}
              />
            </View>

            {/* Color Swatches */}
            <View style={styles.field}>
              <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
                COLOR
              </Text>
              <View style={[styles.swatchBar, { backgroundColor: softBg }]}>
                {QUICK_COLORS.map((hex) => {
                  const selected = accent.toLowerCase() === hex.toLowerCase();
                  return (
                    <Pressable
                      key={hex}
                      accessibilityRole="button"
                      accessibilityLabel={`Select folder color ${hex}`}
                      accessibilityState={{ selected }}
                      onPress={() => vm.setNewFolderColor(hex)}
                      style={[
                        styles.swatch,
                        { backgroundColor: hex },
                        selected && styles.swatchSelected,
                      ]}
                    >
                      {selected ? <AppIcon name="check" size={16} color="#FFFFFF" strokeWidth={2.6} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {vm.modalError ? (
              <View style={[styles.errorBox, { backgroundColor: isDark ? '#351420' : '#FEECEC' }]}>
                <Text style={{ color: isDark ? '#FB7185' : '#BE123C', fontWeight: '600', fontSize: size(12) }}>
                  {vm.modalError}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={[styles.footer, { borderTopColor: palette.border }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => vm.setCreateModalOpen(false)}
              style={[styles.secondaryBtn, { backgroundColor: softBg }]}
            >
              <Text style={[styles.secondaryText, { color: palette.text, fontSize: size(14) }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!canCreate}
              onPress={() => void vm.handleCreateFolder()}
              style={[styles.primaryBtn, { backgroundColor: canCreate ? accent : softBg }]}
            >
              <Text style={[styles.primaryText, { color: canCreate ? '#FFFFFF' : palette.muted, fontSize: size(14) }]}>
                {vm.isSaving ? 'Creating…' : 'Create folder'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(19, 10, 34, 0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, marginTop: 10 },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8,
  },
  circleBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  circleSpacer: { width: 38 },
  modePill: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 999 },
  modeText: { fontWeight: '700' },
  body: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 16 },
  previewWrap: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  previewBadge: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  scopeHint: { fontWeight: '600' },
  field: { gap: 7 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 2 },
  input: { borderRadius: 14, paddingHorizontal: 14, minHeight: 50, fontWeight: '600' },
  swatchBar: { flexDirection: 'row', justifyContent: 'space-between', borderRadius: 16, padding: 12 },
  swatch: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  swatchSelected: { borderWidth: 2.5, borderColor: '#FFFFFF' },
  errorBox: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  secondaryBtn: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontWeight: '700' },
  primaryBtn: { flex: 1.4, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontWeight: '800' },
});
