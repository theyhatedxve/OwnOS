import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { MedicineHeroCard } from '../components/MedicineHeroCard';
import {
  MedicineInventoryList,
  MedicineTodayList,
} from '../components/MedicineLists';
import { MedicineFormSheet } from '../components/MedicineFormSheet';
import { MedicineActionSheets } from '../components/MedicineModals';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  deleteMedication,
  restockMedication,
  saveFullMedication,
  type MedicationView,
} from '../logic/medicine/medicineRepository';
import {
  localIsoDate,
  parseScheduleRule,
  type ScheduleFrequency,
} from '../logic/medicine/medicineRules';
import { useMedicine } from '../logic/medicine/useMedicine';
import { reconcileRemindersOnUnlock } from '../logic/notifications/reconcileOnUnlock';
import { scaleFontSize } from '../styles/theme';

type MedTab = 'today' | 'inventory';

export function MedicineScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedMedicineScreen /> : null;
}

function UnlockedMedicineScreen() {
  const med = useMedicine();
  const { palette, isDark, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const btnBg = isDark ? '#1D162B' : '#FFFFFF';
  const trackBg = isDark ? '#1A1328' : '#EDE6F7';

  const [tab, setTab] = useState<MedTab>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<MedicationView | null>(null);
  const [formName, setFormName] = useState('');
  const [formStrength, setFormStrength] = useState('');
  const [formForm, setFormForm] = useState('Tablet');
  const [formStock, setFormStock] = useState('30');
  const [formThreshold, setFormThreshold] = useState('5');
  const [formDoseLabel, setFormDoseLabel] = useState('1 tablet');
  const [formTime, setFormTime] = useState('08:00');
  const [formFreq, setFormFreq] = useState<ScheduleFrequency>('daily');
  const [formInstructions, setFormInstructions] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSaving, setFormSaving] = useState(false);
  const [menuMed, setMenuMed] = useState<MedicationView | null>(null);
  const [restockTarget, setRestockTarget] = useState<MedicationView | null>(null);
  const [restockQty, setRestockQty] = useState('30');

  const q = searchQuery.trim().toLowerCase();
  const dueTodayDoses = useMemo(() => med.todayDoses.filter((d) => d.status === 'scheduled'), [med.todayDoses]);
  const takenTodayDoses = useMemo(() => med.todayDoses.filter((d) => d.status !== 'scheduled'), [med.todayDoses]);
  const filteredMeds = useMemo(
    () =>
      med.medications.filter(
        (m) =>
          !q ||
          m.displayName.toLowerCase().includes(q) ||
          (m.strengthLabel ?? '').toLowerCase().includes(q) ||
          (m.instructions ?? '').toLowerCase().includes(q)
      ),
    [med.medications, q]
  );
  const lowStockMeds = useMemo(
    () => med.medications.filter((m) => m.stockUnits <= (m.refillThreshold ?? 5)),
    [med.medications]
  );

  const totalToday = dueTodayDoses.length + takenTodayDoses.length;
  const pctToday = totalToday > 0 ? Math.round((takenTodayDoses.length / totalToday) * 100) : 0;
  const nextDose = dueTodayDoses[0] ?? null;
  const nextParent = nextDose ? med.medications.find((m) => m.id === nextDose.medicationId) : undefined;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  function openNewModal() {
    setEditingMed(null); setFormName(''); setFormStrength(''); setFormForm('Tablet');
    setFormStock('30'); setFormThreshold('5'); setFormDoseLabel('1 tablet');
    setFormTime('08:00'); setFormFreq('daily'); setFormInstructions('');
    setFormError(null); setFormOpen(true);
  }

  function openEditModal(item: MedicationView) {
    setMenuMed(null); setEditingMed(item); setFormName(item.displayName);
    setFormStrength(item.strengthLabel ?? ''); setFormForm(item.form ?? 'Tablet');
    setFormStock(String(item.stockUnits)); setFormThreshold(String(item.refillThreshold ?? 5));
    const sched = item.schedules[0];
    setFormDoseLabel(sched?.doseLabel ?? '1 tablet');
    const rule = sched ? parseScheduleRule(sched.scheduleRule) : null;
    setFormFreq(rule && rule.ok ? rule.data.frequency : 'daily');
    setFormTime(rule && rule.ok ? rule.data.time : '08:00');
    setFormInstructions(item.instructions ?? ''); setFormError(null); setFormOpen(true);
  }

  async function handleSaveForm() {
    if (formSaving) return;
    const stock = Number(formStock.trim());
    const threshold = Number(formThreshold.trim());
    if (!Number.isSafeInteger(stock) || stock < 0) { setFormError('Enter a valid stock count (0 or more).'); return; }
    if (!Number.isSafeInteger(threshold) || threshold < 0) { setFormError('Enter a valid buy alert threshold (0 or more).'); return; }
    setFormSaving(true); setFormError(null);
    const res = await saveFullMedication({
      id: editingMed?.id, displayName: formName, form: formForm, strengthLabel: formStrength,
      instructions: formInstructions, stockUnits: stock, refillThreshold: threshold,
      doseLabel: formDoseLabel, doseUnits: 1, frequency: formFreq, timeHHMM: formTime.trim(),
      startDate: localIsoDate(),
    });
    setFormSaving(false);
    if (!res.ok) { setFormError(res.error); return; }
    setFormOpen(false);
    await reconcileRemindersOnUnlock().catch(() => {});
    await med.reload();
  }

  async function handleRestockSubmit() {
    if (!restockTarget) return;
    const units = Number(restockQty.trim());
    if (!Number.isSafeInteger(units) || units <= 0) return;
    const res = await restockMedication(restockTarget.id, units);
    if (!res.ok) return;
    setRestockTarget(null);
    await med.reload();
  }

  function confirmDelete(item: MedicationView) {
    setMenuMed(null);
    Alert.alert(`Delete ${item.displayName}?`, 'This removes the medicine and its scheduled reminders.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteMedication(item.id); await reconcileRemindersOnUnlock().catch(() => {}); await med.reload(); } },
    ]);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} style={({ pressed }) => [styles.circleBtn, { backgroundColor: btnBg, borderColor: palette.border }, pressed && styles.pressed]}>
          <AppIcon name="arrow-left" size={20} color={palette.text} />
        </Pressable>
        <Text accessibilityRole="header" style={[styles.title, { color: palette.text, fontSize: size(22) }]} numberOfLines={1}>
          Medicines
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <MedicineHeroCard
          nextDose={nextDose}
          parentMed={nextParent}
          totalMeds={med.medications.length}
          takenCount={takenTodayDoses.length}
          totalToday={totalToday}
          busy={med.busy}
          onTake={(id) => void med.actOnDose(id, 'taken')}
          onSnooze={(id) => void med.actOnDose(id, 'snoozed', 15)}
          onSkip={(id) => void med.actOnDose(id, 'skipped')}
          onAddFirst={openNewModal}
        />

        {/* Quiet Progress Strip */}
        <View style={[styles.strip, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.stripLeft}>
            <Text style={[styles.stripValue, { color: palette.text, fontSize: size(14) }]}>
              {takenTodayDoses.length} / {totalToday} today
            </Text>
            <View style={[styles.track, { backgroundColor: isDark ? '#2A203E' : '#ECE4F8' }]}>
              <View style={[styles.fill, { width: `${pctToday}%`, backgroundColor: palette.primary }]} />
            </View>
          </View>
          <View style={[styles.stripDivider, { backgroundColor: palette.border }]} />
          <Pressable onPress={() => setTab('inventory')} style={styles.stripRight}>
            <Text style={[styles.stripStatus, { color: lowStockMeds.length > 0 ? '#D97706' : (isDark ? '#4ADE80' : '#15803D'), fontSize: size(13) }]}>
              {lowStockMeds.length === 0 ? 'All stocked' : `${lowStockMeds.length} low stock`}
            </Text>
            <Text style={[styles.stripSub, { color: palette.muted, fontSize: size(11) }]}>
              {med.medications.length} tracked
            </Text>
          </Pressable>
        </View>

        {/* Segmented Switcher */}
        <View style={[styles.segmentBar, { backgroundColor: trackBg }]}>
          {[
            { id: 'today' as const, label: `Today (${dueTodayDoses.length})` },
            { id: 'inventory' as const, label: `Inventory (${med.medications.length})` },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setTab(item.id)} style={[styles.segmentTab, active && { backgroundColor: '#2B0D4F' }]}>
                <Text style={[styles.segmentLabel, { color: active ? '#FFFFFF' : palette.muted, fontSize: size(13) }]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {med.busy ? <ActivityIndicator color={palette.primary} /> : null}
        {med.error ? <View style={[styles.banner, { backgroundColor: isDark ? '#351420' : '#FEECEC' }]}><Text style={{ color: isDark ? '#FB7185' : '#BE123C', fontWeight: '600', fontSize: size(13) }}>{med.error}</Text></View> : null}
        {med.message ? <View style={[styles.banner, { backgroundColor: isDark ? '#122B1E' : '#E6F7ED' }]}><Text style={{ color: isDark ? '#4ADE80' : '#15803D', fontWeight: '600', fontSize: size(13) }}>{med.message}</Text></View> : null}

        {tab === 'today' ? (
          <MedicineTodayList dueDoses={dueTodayDoses} takenDoses={takenTodayDoses} medications={med.medications} onAct={(id, s, m) => void med.actOnDose(id, s, m)} />
        ) : (
          <MedicineInventoryList medications={filteredMeds} lowStockMeds={lowStockMeds} searchQuery={searchQuery} onChangeSearch={setSearchQuery} onEdit={openEditModal} onOpenMenu={setMenuMed} />
        )}

        {med.medications.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={openNewModal}
            style={({ pressed }) => [styles.bottomAddBtn, { backgroundColor: palette.primary }, pressed && styles.pressed]}
          >
            <AppIcon name="plus" size={18} color="#FFFFFF" />
            <Text style={[styles.bottomAddText, { fontSize: size(15) }]}>
              Add new medicine
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <MedicineFormSheet
        visible={formOpen} editing={Boolean(editingMed)} name={formName} strength={formStrength}
        form={formForm} stock={formStock} threshold={formThreshold} doseLabel={formDoseLabel}
        time={formTime} freq={formFreq} instructions={formInstructions} error={formError} saving={formSaving}
        onChangeName={setFormName} onChangeStrength={setFormStrength} onChangeForm={setFormForm}
        onChangeStock={setFormStock} onChangeThreshold={setFormThreshold} onChangeDoseLabel={setFormDoseLabel}
        onChangeTime={setFormTime} onChangeFreq={setFormFreq} onChangeInstructions={setFormInstructions}
        onClose={() => setFormOpen(false)} onSave={() => void handleSaveForm()}
      />

      <MedicineActionSheets
        menuMed={menuMed} restockTarget={restockTarget} restockQty={restockQty}
        onChangeRestockQty={setRestockQty} onCloseMenu={() => setMenuMed(null)}
        onStartRestock={(target) => { setMenuMed(null); setRestockQty('30'); setRestockTarget(target); }}
        onEdit={openEditModal} onDelete={confirmDelete}
        onCloseRestock={() => setRestockTarget(null)} onSubmitRestock={() => void handleRestockSubmit()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  circleBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontWeight: '800', letterSpacing: -0.4 },
  bottomAddBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, borderRadius: 16, marginTop: 4 },
  bottomAddText: { color: '#FFFFFF', fontWeight: '800' },
  content: { paddingHorizontal: 16, paddingBottom: 40, gap: 14 },
  strip: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 12, gap: 12 },
  stripLeft: { flex: 1.2, gap: 6 },
  stripValue: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: { height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  stripDivider: { width: 1, height: 28 },
  stripRight: { alignItems: 'flex-end', gap: 1 },
  stripStatus: { fontWeight: '800' },
  stripSub: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  segmentBar: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  segmentTab: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmentLabel: { fontWeight: '700' },
  banner: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  pressed: { opacity: 0.75 },
});
