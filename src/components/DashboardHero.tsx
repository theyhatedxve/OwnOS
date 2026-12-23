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
  const { palette, isDark, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const btnBg = isDark ? '#1D162B' : '#FFFFFF';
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
            { backgroundColor: btnBg, borderColor: palette.border },
            pressed && styles.pressed,
          ]}
        >
          <Menu size={20} color={palette.text} strokeWidth={2.1} />
        </Pressable>

        <Text style={[styles.dateText, { color: palette.muted, fontSize: size(13) }]}>
          {dateLabel}
        </Text>
      </View>

      <Text
        accessibilityRole="header"
        style={[styles.greeting, { color: palette.text, fontSize: size(30) }]}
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
              idx > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: palette.border },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.metricValue, { color: palette.text, fontSize: size(18) }]}>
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
    width: 40, height: 40, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center', justifyContent: 'center',
  },
  dateText: { fontWeight: '600' },
  greeting: { fontWeight: '800', letterSpacing: -0.7, marginTop: -2 },
  metricsBar: {
    flexDirection: 'row', borderRadius: 16, borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  metricCell: { flex: 1, alignItems: 'center', paddingVertical: 12, gap: 2 },
  metricValue: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  metricLabel: { fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
