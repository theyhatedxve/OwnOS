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
import type { MedicationView } from '../logic/medicine/medicineRepository';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

const RESTOCK_PRESETS = [10, 30, 60] as const;

export function MedicineActionSheets({
  menuMed,
  restockTarget,
  restockQty,
  onChangeRestockQty,
  onCloseMenu,
  onStartRestock,
  onEdit,
  onDelete,
  onCloseRestock,
  onSubmitRestock,
}: {
  menuMed: MedicationView | null;
  restockTarget: MedicationView | null;
  restockQty: string;
  onChangeRestockQty: (q: string) => void;
  onCloseMenu: () => void;
  onStartRestock: (m: MedicationView) => void;
  onEdit: (m: MedicationView) => void;
  onDelete: (m: MedicationView) => void;
  onCloseRestock: () => void;
  onSubmitRestock: () => void;
}) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  return (
    <>
      <Modal visible={menuMed !== null} transparent animationType="fade" onRequestClose={onCloseMenu}>
        <Pressable style={styles.backdrop} onPress={onCloseMenu}>
          <Pressable style={[styles.sheet, { backgroundColor: palette.surface }]} onPress={() => undefined}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
            <Text style={[styles.menuTitle, { color: palette.text, fontSize: size(16) }]} numberOfLines={1}>
              {menuMed?.displayName}
            </Text>
            {menuMed ? (
              <View style={[styles.menuCard, { backgroundColor: softBg }]}>
                <Pressable onPress={() => onStartRestock(menuMed)} style={styles.menuRow}>
                  <AppIcon name="plus" size={18} color={palette.primary} />
                  <Text style={[styles.menuText, { color: palette.text, fontSize: size(14) }]}>Restock medicine</Text>
                </Pressable>
                <View style={[styles.divider, { borderTopColor: palette.border }]} />
                <Pressable onPress={() => onEdit(menuMed)} style={styles.menuRow}>
                  <AppIcon name="pencil" size={17} color={palette.primary} />
                  <Text style={[styles.menuText, { color: palette.text, fontSize: size(14) }]}>Edit medicine</Text>
                </Pressable>
                <View style={[styles.divider, { borderTopColor: palette.border }]} />
                <Pressable onPress={() => onDelete(menuMed)} style={styles.menuRow}>
                  <AppIcon name="trash" size={17} color={palette.danger} />
                  <Text style={[styles.menuText, { color: palette.danger, fontSize: size(14) }]}>Delete medicine</Text>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={restockTarget !== null} transparent animationType="slide" onRequestClose={onCloseRestock}>
        <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
            <View style={styles.topBar}>
              <Text style={[styles.menuTitle, { color: palette.text, fontSize: size(17), paddingHorizontal: 0 }]} numberOfLines={1}>
                Restock {restockTarget?.displayName}
              </Text>
              <Pressable onPress={onCloseRestock} style={[styles.circleBtn, { backgroundColor: softBg }]}>
                <AppIcon name="x" size={16} color={palette.muted} />
              </Pressable>
            </View>
            <View style={styles.body}>
              <Text style={[styles.label, { color: palette.muted, fontSize: size(11) }]}>ADD UNITS BOUGHT</Text>
              <TextInput value={restockQty} onChangeText={onChangeRestockQty} keyboardType="number-pad" style={[styles.input, styles.num, { backgroundColor: softBg, color: palette.text, fontSize: size(20) }]} />
              <View style={[styles.segTrack, { backgroundColor: softBg }]}>
                {RESTOCK_PRESETS.map((qty) => {
                  const active = restockQty === String(qty);
                  return (
                    <Pressable key={qty} onPress={() => onChangeRestockQty(String(qty))} style={[styles.segPill, active && { backgroundColor: '#2B0D4F' }]}>
                      <Text style={[styles.segText, { color: active ? '#FFFFFF' : palette.text, fontSize: size(13) }]}>+{qty}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={[styles.footer, { borderTopColor: palette.border }]}>
              <Pressable onPress={onCloseRestock} style={[styles.secondaryBtn, { backgroundColor: softBg }]}>
                <Text style={[styles.secondaryText, { color: palette.text, fontSize: size(14) }]}>Cancel</Text>
              </Pressable>
              <Pressable onPress={onSubmitRestock} style={[styles.primaryBtn, { backgroundColor: palette.primary }]}>
                <Text style={[styles.primaryText, { fontSize: size(14) }]}>Add stock</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(19, 10, 34, 0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 8 },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, marginTop: 10 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 },
  circleBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 16, paddingVertical: 8, gap: 12 },
  label: { fontWeight: '700', letterSpacing: 0.7 },
  input: { borderRadius: 12, paddingHorizontal: 12, minHeight: 46, fontWeight: '600' },
  num: { fontVariant: ['tabular-nums'], fontWeight: '700' },
  segTrack: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  segPill: { flex: 1, minHeight: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segText: { fontWeight: '700' },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  secondaryBtn: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontWeight: '700' },
  primaryBtn: { flex: 1.4, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '800' },
  menuTitle: { fontWeight: '800', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 },
  menuCard: { marginHorizontal: 16, marginBottom: 14, borderRadius: 16, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 50 },
  menuText: { fontWeight: '600' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 44 },
});
