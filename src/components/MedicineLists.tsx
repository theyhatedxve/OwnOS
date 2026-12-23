import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Calendar, Check, Clock, MoreVertical, Pill } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { DoseOccurrenceView } from '../logic/medicine/doseRepository';
import { formatClockTime } from '../logic/medicine/doseRepository';
import type { MedicationView } from '../logic/medicine/medicineRepository';
import {
  calculateMedicineSupply,
  formatScheduleRuleLabel,
} from '../logic/medicine/medicineRules';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

export function MedicineTodayList({
  dueDoses,
  takenDoses,
  medications,
  onAct,
}: {
  dueDoses: DoseOccurrenceView[];
  takenDoses: DoseOccurrenceView[];
  medications: MedicationView[];
  onAct: (doseId: string, status: 'taken' | 'snoozed' | 'skipped', mins?: number) => void;
}) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const warnBg = isDark ? '#3B2D12' : '#FEF3C7';
  const warnFg = isDark ? '#FBBF24' : '#B45309';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  return (
    <View style={styles.wrap}>
      <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
        DUE TODAY · {dueDoses.length}
      </Text>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {dueDoses.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyText, { color: palette.muted, fontSize: size(13) }]}>
              No pending doses right now.
            </Text>
          </View>
        ) : (
          dueDoses.map((dose, idx) => {
            const parent = medications.find((m) => m.id === dose.medicationId);
            const stock = parent?.stockUnits ?? 0;
            const low = stock <= (parent?.refillThreshold ?? 5);
            return (
              <View key={dose.id}>
                {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: false }}
                    onPress={() => onAct(dose.id, 'taken')}
                    style={[styles.checkCircle, { borderColor: palette.primary }]}
                  />
                  <View style={styles.rowBody}>
                    <Text style={[styles.title, { color: palette.text, fontSize: size(15) }]} numberOfLines={1}>
                      {dose.medicationName}
                    </Text>
                    <View style={styles.metaRow}>
                      <Clock size={11} color={palette.primary} />
                      <Text style={[styles.meta, { color: palette.muted, fontSize: size(12) }]}>
                        {formatClockTime(dose.scheduledAt)} · {dose.doseLabel}
                      </Text>
                      {low ? (
                        <View style={[styles.miniPill, { backgroundColor: warnBg }]}>
                          <Text style={[styles.miniPillText, { color: warnFg, fontSize: size(10) }]}>
                            {stock} left
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.actions}>
                      <Pressable onPress={() => onAct(dose.id, 'taken')} style={[styles.actionBtn, { backgroundColor: palette.primary }]}>
                        <Text style={[styles.actionText, { color: '#FFFFFF', fontSize: size(12) }]}>Mark taken</Text>
                      </Pressable>
                      <Pressable onPress={() => onAct(dose.id, 'snoozed', 15)} style={[styles.actionBtn, { backgroundColor: softBg }]}>
                        <Text style={[styles.actionText, { color: palette.text, fontSize: size(12) }]}>+15m</Text>
                      </Pressable>
                      <Pressable onPress={() => onAct(dose.id, 'skipped')} style={[styles.actionBtn, { backgroundColor: softBg }]}>
                        <Text style={[styles.actionText, { color: palette.muted, fontSize: size(12) }]}>Skip</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </View>

      {takenDoses.length > 0 ? (
        <>
          <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11), marginTop: 6 }]}>
            LOGGED TODAY · {takenDoses.length}
          </Text>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            {takenDoses.map((dose, idx) => (
              <View key={dose.id}>
                {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
                <View style={styles.row}>
                  <View style={[styles.checkCircle, styles.checkDone]}>
                    <Check size={13} color="#FFFFFF" strokeWidth={2.5} />
                  </View>
                  <View style={styles.rowBody}>
                    <Text style={[styles.title, styles.titleDone, { color: palette.muted, fontSize: size(14) }]} numberOfLines={1}>
                      {dose.medicationName}
                    </Text>
                    <Text style={[styles.meta, { color: palette.muted, fontSize: size(12) }]}>
                      {dose.status === 'taken' ? 'Taken' : dose.status} · {formatClockTime(dose.scheduledAt)} · {dose.doseLabel}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

export function MedicineInventoryList({
  medications,
  lowStockMeds,
  searchQuery,
  onChangeSearch,
  onEdit,
  onOpenMenu,
}: {
  medications: MedicationView[];
  lowStockMeds: MedicationView[];
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  onEdit: (m: MedicationView) => void;
  onOpenMenu: (m: MedicationView) => void;
}) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const warnBg = isDark ? '#3B2D12' : '#FEF3C7';
  const warnFg = isDark ? '#FBBF24' : '#B45309';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  return (
    <View style={styles.wrap}>
      <View style={[styles.searchRow, { backgroundColor: softBg }]}>
        <AppIcon name="search" size={16} color={palette.muted} />
        <TextInput
          value={searchQuery}
          onChangeText={onChangeSearch}
          placeholder="Search medicines..."
          placeholderTextColor={palette.muted}
          style={[styles.searchInput, { color: palette.text, fontSize: size(14) }]}
        />
        {searchQuery.length > 0 ? (
          <Pressable hitSlop={8} onPress={() => onChangeSearch('')}>
            <AppIcon name="x" size={15} color={palette.muted} />
          </Pressable>
        ) : null}
      </View>

      {lowStockMeds.length > 0 ? (
        <View style={[styles.alertBox, { backgroundColor: warnBg }]}>
          <Text style={[styles.alertTitle, { color: warnFg, fontSize: size(13) }]}>
            {lowStockMeds.length === 1
              ? `Time to buy ${lowStockMeds[0].displayName}`
              : `${lowStockMeds.length} medicines running low`}
          </Text>
          <Text style={[styles.alertBody, { color: warnFg, fontSize: size(12) }]}>
            {lowStockMeds.map((m) => `${m.displayName} (${m.stockUnits} left)`).join(' · ')}
          </Text>
        </View>
      ) : null}

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {medications.length === 0 ? (
          <View style={styles.emptyBox}>
            <Pill size={24} color={palette.muted} strokeWidth={2} />
            <Text style={[styles.emptyText, { color: palette.muted, fontSize: size(13) }]}>
              No medicines match your list.
            </Text>
          </View>
        ) : (
          medications.map((item, idx) => {
            const threshold = item.refillThreshold ?? 5;
            const low = item.stockUnits <= threshold;
            const sched = item.schedules[0];
            const supply = calculateMedicineSupply(item.stockUnits, item.refillThreshold, item.schedules);
            return (
              <View key={item.id}>
                {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
                <Pressable onPress={() => onEdit(item)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <View style={[styles.medIcon, { backgroundColor: low ? warnBg : softBg }]}>
                    <Pill size={17} color={low ? warnFg : palette.primary} strokeWidth={2.1} />
                  </View>
                  <View style={styles.rowBody}>
                    <Text style={[styles.title, { color: palette.text, fontSize: size(15) }]} numberOfLines={1}>
                      {item.displayName}
                    </Text>
                    <Text style={[styles.meta, { color: palette.muted, fontSize: size(12) }]} numberOfLines={1}>
                      {[item.strengthLabel, item.form, sched ? formatScheduleRuleLabel(sched.scheduleRule) : null]
                        .filter(Boolean)
                        .join(' · ') || 'No schedule'}
                    </Text>
                    <View style={styles.metaRow}>
                      <View style={[styles.miniPill, { backgroundColor: low ? warnBg : softBg }]}>
                        <Text style={[styles.miniPillText, { color: low ? warnFg : palette.text, fontSize: size(11) }]}>
                          {item.stockUnits} left (~{supply.daysRemaining}d)
                        </Text>
                      </View>
                      <View style={[styles.miniPill, { backgroundColor: supply.daysUntilBuy === 0 ? warnBg : softBg }]}>
                        <Calendar size={10} color={supply.daysUntilBuy === 0 ? warnFg : palette.primary} />
                        <Text style={[styles.miniPillText, { color: supply.daysUntilBuy === 0 ? warnFg : palette.primary, fontSize: size(11) }]}>
                          Buy {supply.buyDateLabel}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Pressable hitSlop={8} onPress={() => onOpenMenu(item)} style={styles.moreBtn}>
                    <MoreVertical size={18} color={palette.muted} />
                  </Pressable>
                </Pressable>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 2 },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 60 },
  emptyBox: { padding: 24, alignItems: 'center', gap: 8 },
  emptyText: { fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  checkCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  medIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, gap: 4 },
  title: { fontWeight: '700' },
  titleDone: { textDecorationLine: 'line-through', fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  meta: { fontWeight: '500' },
  miniPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  miniPillText: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: 6, marginTop: 4 },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9 },
  actionText: { fontWeight: '700' },
  moreBtn: { padding: 6 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, minHeight: 44 },
  searchInput: { flex: 1, paddingVertical: 8, fontWeight: '500' },
  alertBox: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
  alertTitle: { fontWeight: '800' },
  alertBody: { fontWeight: '500', opacity: 0.9 },
  pressed: { opacity: 0.72 },
});
