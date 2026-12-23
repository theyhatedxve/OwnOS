import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, PiggyBank, Trash2 } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { SavingsGoalView } from '../logic/finance/goalsRepository';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { scaleFontSize } from '../styles/theme';

export type GoalCardProps = {
  goal: SavingsGoalView;
  busy: boolean;
  onMove: () => void;
  onArchive: () => void;
};

export function GoalCard({ goal, busy, onMove, onArchive }: GoalCardProps) {
  const { palette, isDark, preferences } = usePreferences();
  const pct = Math.min(100, Math.max(0, goal.percentComplete));
  const done = goal.status === 'completed' || pct >= 100;
  const remainingMinor = Math.max(0, goal.targetMinor - goal.savedMinor);
  const accent = done ? (isDark ? '#4ADE80' : '#15803D') : palette.primary;
  const iconBg = done
    ? isDark
      ? '#122B1E'
      : '#E6F7ED'
    : isDark
      ? '#2A1D42'
      : '#F2EAFF';
  const trackBg = isDark ? '#2A203E' : '#ECE4F8';
  const pillBg = done
    ? isDark
      ? '#122B1E'
      : '#E6F7ED'
    : isDark
      ? '#2A1D42'
      : '#F2EAFF';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  function confirmArchive() {
    Alert.alert(
      `Archive ${goal.name}?`,
      'Archived goals keep their history and are hidden from active goals.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Archive', style: 'destructive', onPress: onArchive },
      ]
    );
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
          {done ? (
            <CheckCircle2 size={18} color={accent} strokeWidth={2.1} />
          ) : (
            <PiggyBank size={18} color={accent} strokeWidth={2.1} />
          )}
        </View>
        <View style={styles.titleCol}>
          <Text
            style={[styles.name, { color: palette.text, fontSize: size(15) }]}
            numberOfLines={1}
          >
            {goal.name}
          </Text>
          <Text
            style={[styles.meta, { color: palette.muted, fontSize: size(12) }]}
            numberOfLines={1}
          >
            {goal.targetDate ? `Target ${goal.targetDate}` : 'No deadline'}
            {goal.linkedEnvelopeName ? ` · ${goal.linkedEnvelopeName}` : ''}
          </Text>
        </View>
        <View style={[styles.pctPill, { backgroundColor: pillBg }]}>
          <Text style={[styles.pctText, { color: accent, fontSize: size(12) }]}>
            {done ? 'Reached' : `${goal.percentComplete}%`}
          </Text>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: trackBg }]}>
        <View
          style={[styles.fill, { width: `${pct}%`, backgroundColor: accent }]}
        />
      </View>

      <View style={styles.amountsRow}>
        <Text
          style={[styles.saved, { color: palette.text, fontSize: size(14) }]}
          numberOfLines={1}
        >
          {formatMinorToMoney(goal.savedMinor, goal.currencyCode)}{' '}
          <Text style={[styles.target, { color: palette.muted, fontSize: size(12) }]}>
            of {formatMinorToMoney(goal.targetMinor, goal.currencyCode)}
          </Text>
        </Text>
        <Text style={[styles.left, { color: done ? accent : palette.muted, fontSize: size(12) }]}>
          {done
            ? 'Goal complete'
            : `${formatMinorToMoney(remainingMinor, goal.currencyCode)} left`}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={onMove}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: isDark ? '#2A1D42' : '#F2EAFF' },
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.primaryBtnText,
              { color: palette.primary, fontSize: size(13) },
            ]}
          >
            Add / Withdraw
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Archive ${goal.name}`}
          disabled={busy}
          onPress={confirmArchive}
          style={({ pressed }) => [
            styles.archiveBtn,
            { backgroundColor: isDark ? '#1A1328' : '#F4F0FA' },
            pressed && styles.pressed,
          ]}
        >
          <Trash2 size={16} color={palette.muted} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 12,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: { flex: 1, gap: 2 },
  name: { fontWeight: '700' },
  meta: { fontWeight: '500' },
  pctPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pctText: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  amountsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  saved: { fontWeight: '800', fontVariant: ['tabular-nums'], flexShrink: 1 },
  target: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  left: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primaryBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontWeight: '700' },
  archiveBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
});
