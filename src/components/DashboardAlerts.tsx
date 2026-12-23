import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';

export type DashboardAlertsProps = {
  overdueTaskCount: number;
  dosesDueToday: number;
  pendingBills: number;
  onOpenTasks: () => void;
  onOpenMedicine: () => void;
  onOpenRecurring: () => void;
};

export function DashboardAlerts({
  overdueTaskCount,
  dosesDueToday,
  pendingBills,
  onOpenTasks,
  onOpenMedicine,
  onOpenRecurring,
}: DashboardAlertsProps) {
  const { palette, isDark, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const items = [
    overdueTaskCount > 0 && {
      key: 'overdue',
      label:
        overdueTaskCount === 1
          ? '1 task overdue'
          : `${overdueTaskCount} tasks overdue`,
      action: 'Review',
      tone: palette.danger,
      bg: isDark ? '#351520' : '#FDECEC',
      border: isDark ? '#5C2232' : '#F5C7C7',
      onPress: onOpenTasks,
    },
    dosesDueToday > 0 && {
      key: 'doses',
      label:
        dosesDueToday === 1
          ? '1 dose due today'
          : `${dosesDueToday} doses due today`,
      action: 'Log',
      tone: palette.warning,
      bg: isDark ? '#332610' : '#FDF3E0',
      border: isDark ? '#573F18' : '#F2D9AE',
      onPress: onOpenMedicine,
    },
    pendingBills > 0 && {
      key: 'bills',
      label:
        pendingBills === 1 ? '1 pending bill' : `${pendingBills} pending bills`,
      action: 'Open',
      tone: palette.primary,
      bg: palette.primaryLight,
      border: palette.border,
      onPress: onOpenRecurring,
    },
  ].filter(Boolean) as {
    key: string;
    label: string;
    action: string;
    tone: string;
    bg: string;
    border: string;
    onPress: () => void;
  }[];

  if (items.length === 0) return null;

  return (
    <View style={styles.stack}>
      {items.map((alert) => (
        <Pressable
          key={alert.key}
          accessibilityRole="button"
          onPress={alert.onPress}
          style={({ pressed }) => [
            styles.pill,
            { backgroundColor: alert.bg, borderColor: alert.border },
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.left}>
            <View style={[styles.dot, { backgroundColor: alert.tone }]} />
            <Text style={[styles.label, { color: alert.tone, fontSize: size(13) }]}>
              {alert.label}
            </Text>
          </View>
          <Text style={[styles.action, { color: alert.tone, fontSize: size(12) }]}>
            {alert.action}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontWeight: '700' },
  action: { fontWeight: '800' },
  pressed: { opacity: 0.74 },
});
