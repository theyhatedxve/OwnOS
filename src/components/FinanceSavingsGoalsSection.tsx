import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, PiggyBank } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { SavingsGoalView } from '../logic/finance/goalsRepository';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

export type FinanceSavingsGoalsSectionProps = {
  goals: SavingsGoalView[];
  displayMoney: (minor: number, currencyCode: string) => string;
};

export function FinanceSavingsGoalsSection({
  goals,
  displayMoney,
}: FinanceSavingsGoalsSectionProps) {
  const { palette, isDark, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const incomeColor = isDark ? '#4ADE80' : '#15803D';
  const trackBg = isDark ? '#2A203E' : '#ECE4F8';

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.titleCluster}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: palette.text, fontSize: size(16) }]}
          >
            Savings Goals
          </Text>
          {goals.length > 0 ? (
            <Text style={[styles.count, { color: palette.muted, fontSize: size(13) }]}>
              {goals.length}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/finance/goals')}
          style={({ pressed }) => [
            styles.manageBtn,
            { backgroundColor: isDark ? '#2A1D42' : '#F2EAFF' },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.manageText, { color: palette.primary, fontSize: size(12) }]}>
            {goals.length === 0 ? '+ Add goal' : 'Manage'}
          </Text>
          {goals.length > 0 ? (
            <AppIcon name="chevron-right" size={14} color={palette.primary} />
          ) : null}
        </Pressable>
      </View>

      {goals.length === 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/finance/goals')}
          style={({ pressed }) => [
            styles.emptyCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
            pressed && styles.pressed,
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: isDark ? '#2A1D42' : '#F2EAFF' }]}>
            <PiggyBank size={18} color={palette.primary} strokeWidth={2.1} />
          </View>
          <View style={styles.rowBody}>
            <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}>
              Start a savings goal
            </Text>
            <Text style={[styles.rowMeta, { color: palette.muted, fontSize: size(12) }]}>
              Track emergency funds, travel, or big purchases
            </Text>
          </View>
          <AppIcon name="chevron-right" size={16} color={palette.muted} />
        </Pressable>
      ) : (
        <View
          style={[
            styles.groupCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {goals.map((goal, idx) => {
            const pct = Math.min(100, Math.max(0, goal.percentComplete));
            const done = goal.status === 'completed' || pct >= 100;
            const accent = done ? incomeColor : palette.primary;
            const iconBg = done
              ? isDark
                ? '#122B1E'
                : '#E6F7ED'
              : isDark
                ? '#2A1D42'
                : '#F2EAFF';

            return (
              <View key={goal.id}>
                {idx > 0 ? (
                  <View style={[styles.divider, { borderTopColor: palette.border }]} />
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/finance/goals')}
                  style={({ pressed }) => [styles.goalRow, pressed && styles.pressed]}
                >
                  <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                    {done ? (
                      <CheckCircle2 size={17} color={accent} strokeWidth={2.1} />
                    ) : (
                      <PiggyBank size={17} color={accent} strokeWidth={2.1} />
                    )}
                  </View>
                  <View style={styles.rowBody}>
                    <View style={styles.rowTop}>
                      <Text
                        style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}
                        numberOfLines={1}
                      >
                        {goal.name}
                      </Text>
                      <Text style={[styles.pctText, { color: accent, fontSize: size(12) }]}>
                        {done ? 'Reached' : `${goal.percentComplete}%`}
                      </Text>
                    </View>
                    <View style={[styles.track, { backgroundColor: trackBg }]}>
                      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: accent }]} />
                    </View>
                    <Text style={[styles.rowMeta, { color: palette.muted, fontSize: size(12) }]} numberOfLines={1}>
                      {displayMoney(goal.savedMinor, goal.currencyCode)} of{' '}
                      {displayMoney(goal.targetMinor, goal.currencyCode)}
                      {goal.targetDate ? ` · ${goal.targetDate}` : ''}
                    </Text>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  titleCluster: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  title: { fontWeight: '800', letterSpacing: -0.2 },
  count: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  manageBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  manageText: { fontWeight: '700' },
  emptyCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 14,
  },
  groupCard: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 62 },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  iconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, gap: 5 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowTitle: { fontWeight: '700', flex: 1 },
  pctText: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: { height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  rowMeta: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.75 },
});
