import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, CheckCircle2, Clock, Pill } from 'lucide-react-native';

import type { DoseOccurrenceView } from '../logic/medicine/doseRepository';
import { formatClockTime } from '../logic/medicine/doseRepository';
import type { MedicationView } from '../logic/medicine/medicineRepository';
import { scaleFontSize } from '../styles/theme';
import { usePreferences } from '../context/PreferencesContext';
import { AppIcon } from './AppIcon';

export type MedicineHeroCardProps = {
  nextDose: DoseOccurrenceView | null;
  parentMed?: MedicationView;
  totalMeds: number;
  takenCount: number;
  totalToday: number;
  busy: boolean;
  onTake: (doseId: string) => void;
  onSnooze: (doseId: string) => void;
  onSkip: (doseId: string) => void;
  onAddFirst: () => void;
};

export function MedicineHeroCard({
  nextDose,
  parentMed,
  totalMeds,
  takenCount,
  totalToday,
  busy,
  onTake,
  onSnooze,
  onSkip,
  onAddFirst,
}: MedicineHeroCardProps) {
  const { preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const takenPct = totalToday > 0 ? Math.round((takenCount / totalToday) * 100) : 0;

  if (nextDose) {
    const stock = parentMed?.stockUnits ?? 0;
    const low = stock <= (parentMed?.refillThreshold ?? 5);
    const meta = [nextDose.doseLabel, parentMed?.strengthLabel, parentMed?.instructions]
      .filter(Boolean)
      .join(' · ');

    return (
      <View style={styles.hero}>
        <View style={styles.topRow}>
          <View style={styles.badge}>
            <Clock size={12} color="#FFFFFF" strokeWidth={2.2} />
            <Text style={[styles.badgeText, { fontSize: size(11) }]}>
              NEXT · {formatClockTime(nextDose.scheduledAt)}
            </Text>
          </View>
          <View style={[styles.stockPill, low && styles.stockPillLow]}>
            <Text style={[styles.stockText, low && styles.stockTextLow, { fontSize: size(11) }]}>
              {stock} left{low ? ' · Low' : ''}
            </Text>
          </View>
        </View>

        <View style={styles.medRow}>
          <View style={styles.iconTile}>
            <Pill size={22} color="#FFFFFF" strokeWidth={2.1} />
          </View>
          <View style={styles.medMeta}>
            <Text style={[styles.medName, { fontSize: size(20) }]} numberOfLines={1}>
              {nextDose.medicationName}
            </Text>
            <Text style={[styles.medSub, { fontSize: size(13) }]} numberOfLines={1}>
              {meta}
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Take ${nextDose.medicationName}`}
          disabled={busy}
          onPress={() => onTake(nextDose.id)}
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
        >
          <CheckCircle2 size={18} color="#111318" strokeWidth={2.3} />
          <Text style={[styles.primaryText, { fontSize: size(15) }]}>Take medicine</Text>
        </Pressable>

        <View style={styles.secondaryRow}>
          <Pressable
            disabled={busy}
            onPress={() => onSnooze(nextDose.id)}
            style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}
          >
            <Text style={[styles.ghostText, { fontSize: size(13) }]}>Snooze 15m</Text>
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={() => onSkip(nextDose.id)}
            style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressed]}
          >
            <Text style={[styles.ghostText, { fontSize: size(13) }]}>Skip dose</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (totalMeds === 0) {
    return (
      <View style={styles.hero}>
        <View style={styles.medRow}>
          <View style={styles.iconTile}>
            <Pill size={22} color="#FFFFFF" strokeWidth={2.1} />
          </View>
          <View style={styles.medMeta}>
            <Text style={[styles.medName, { fontSize: size(20) }]}>Never miss a dose</Text>
            <Text style={[styles.medSub, { fontSize: size(13) }]}>
              Track schedules, stock, and refill alerts in one place.
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onAddFirst}
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
        >
          <AppIcon name="plus" size={18} color="#111318" />
          <Text style={[styles.primaryText, { fontSize: size(15) }]}>Add first medicine</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.hero}>
      <View style={styles.topRow}>
        <View style={styles.badge}>
          <CheckCircle2 size={12} color="#4ADE80" strokeWidth={2.3} />
          <Text style={[styles.badgeText, { color: '#4ADE80', fontSize: size(11) }]}>
            ALL CAUGHT UP
          </Text>
        </View>
        <Text style={[styles.stockText, { fontSize: size(12) }]}>{takenPct}% done</Text>
      </View>
      <View style={styles.medRow}>
        <View style={[styles.iconTile, styles.iconTileDone]}>
          <Check size={22} color="#4ADE80" strokeWidth={2.5} />
        </View>
        <View style={styles.medMeta}>
          <Text style={[styles.medName, { fontSize: size(20) }]}>Today&apos;s doses done</Text>
          <Text style={[styles.medSub, { fontSize: size(13) }]}>
            {takenCount} of {totalToday} logged today.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#111318', borderRadius: 22, padding: 18, gap: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
  },
  badgeText: { color: '#FFFFFF', fontWeight: '700', letterSpacing: 0.5 },
  stockPill: { backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  stockPillLow: { backgroundColor: 'rgba(245,158,11,0.28)' },
  stockText: { color: 'rgba(255,255,255,0.9)', fontWeight: '700', fontVariant: ['tabular-nums'] },
  stockTextLow: { color: '#FDE68A' },
  medRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconTile: { width: 46, height: 46, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  iconTileDone: { backgroundColor: 'rgba(74,222,128,0.16)' },
  medMeta: { flex: 1, gap: 2 },
  medName: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.3 },
  medSub: { color: 'rgba(255,255,255,0.72)', fontWeight: '500' },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    minHeight: 48, borderRadius: 14, backgroundColor: '#FFFFFF',
  },
  primaryText: { color: '#111318', fontWeight: '800' },
  secondaryRow: { flexDirection: 'row', gap: 8 },
  ghostBtn: {
    flex: 1, minHeight: 38, borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center',
  },
  ghostText: { color: 'rgba(255,255,255,0.92)', fontWeight: '700' },
  pressed: { opacity: 0.78 },
});
