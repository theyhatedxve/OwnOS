import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Menu } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { DashboardCounts } from '../logic/dashboard/dashboardCounts';
import { scaleFontSize } from '../styles/theme';

export type DashboardHeroProps = {
  greeting: string;
  dateLabel: string;
  counts: DashboardCounts;
  onOpenSidebar: () => void;
  onOpenVault: () => void;
  onOpenNotes: () => void;
  onOpenTasks: () => void;
};

export function DashboardHero({
  greeting,
  dateLabel,
  counts,
  onOpenSidebar,
  onOpenNotes,
  onOpenTasks,
  onOpenVault,
}: DashboardHeroProps) {
  const { palette, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const metrics = [
    { label: 'Credentials', value: counts.vaultItems, onPress: onOpenVault },
    { label: 'Notes', value: counts.savedNotes, onPress: onOpenNotes },
    { label: 'Tasks', value: counts.openTasks, onPress: onOpenTasks },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open sidebar menu"
          hitSlop={8}
          onPress={onOpenSidebar}
          style={({ pressed }) => [
            styles.menuBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
            pressed && styles.pressed,
          ]}
        >
          <Menu size={19} color={palette.text} strokeWidth={2.2} />
        </Pressable>

        <View
          style={[
            styles.datePill,
            { backgroundColor: palette.surfaceSoft, borderColor: palette.border },
          ]}
        >
          <View style={[styles.dateDot, { backgroundColor: palette.primary }]} />
          <Text style={[styles.dateText, { color: palette.text, fontSize: size(12) }]}>
            {dateLabel}
          </Text>
        </View>
      </View>

      <Text
        accessibilityRole="header"
        style={[styles.greeting, { color: palette.text, fontSize: size(32) }]}
      >
        {greeting}
      </Text>

      <View
        style={[
          styles.metricsBar,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        {metrics.map((metric, idx) => (
          <Pressable
            key={metric.label}
            accessibilityRole="button"
            accessibilityLabel={`${metric.value} ${metric.label}`}
            onPress={metric.onPress}
            style={({ pressed }) => [
              styles.metricCell,
              idx > 0 && { borderLeftWidth: 1, borderLeftColor: palette.border },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.metricValue, { color: palette.text, fontSize: size(20) }]}>
              {metric.value}
            </Text>
            <Text
              style={[styles.metricLabel, { color: palette.muted, fontSize: size(11) }]}
              numberOfLines={1}
            >
              {metric.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  menuBtn: {
    width: 42, height: 42, borderRadius: 14, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  datePill: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1,
  },
  dateDot: { width: 6, height: 6, borderRadius: 3 },
  dateText: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  greeting: { fontWeight: '800', letterSpacing: -0.9, marginTop: -2 },
  metricsBar: {
    flexDirection: 'row', borderRadius: 18, borderWidth: 1,
    overflow: 'hidden',
  },
  metricCell: { flex: 1, alignItems: 'flex-start', paddingHorizontal: 14, paddingVertical: 13, gap: 2 },
  metricValue: { fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -0.4 },
  metricLabel: { fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
