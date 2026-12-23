import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  KeyRound,
  Lock,
  Menu,
  Pill,
  ShieldCheck,
  Wallet,
} from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { DashboardCounts } from '../logic/dashboard/dashboardCounts';
import { scaleFontSize } from '../styles/theme';

export type DashboardHeroProps = {
  greeting: string;
  dateLabel: string;
  counts: DashboardCounts;
  onOpenSidebar: () => void;
  onOpenSettings: () => void;
  onLockNow: () => void;
  onOpenVault: () => void;
  onOpenFinance: () => void;
  onOpenMedicine: () => void;
  onOpenPasswordGenerator: () => void;
};

export function DashboardHero({
  greeting,
  dateLabel,
  counts,
  onOpenSidebar,
  onOpenSettings,
  onLockNow,
  onOpenVault,
  onOpenFinance,
  onOpenMedicine,
  onOpenPasswordGenerator,
}: DashboardHeroProps) {
  const { palette, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const quickSpaces = [
    {
      key: 'vault',
      label: 'Vault',
      count: counts.vaultItems,
      icon: KeyRound,
      onPress: onOpenVault,
    },
    {
      key: 'finance',
      label: 'Finance',
      count: counts.activeWallets,
      icon: Wallet,
      onPress: onOpenFinance,
    },
    {
      key: 'medicine',
      label: 'Medicine',
      count: counts.dosesDueToday > 0 ? counts.dosesDueToday : counts.activeMedications,
      highlight: counts.dosesDueToday > 0,
      icon: Pill,
      onPress: onOpenMedicine,
    },
    {
      key: 'generator',
      label: 'Keys',
      count: 0,
      icon: ShieldCheck,
      onPress: onOpenPasswordGenerator,
    },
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
            styles.iconBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
            pressed && styles.pressed,
          ]}
        >
          <Menu size={19} color={palette.text} strokeWidth={2.2} />
        </Pressable>

        <View style={styles.topRight}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lock OwnOS"
            hitSlop={8}
            onPress={onLockNow}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: palette.surface, borderColor: palette.border },
              pressed && styles.pressed,
            ]}
          >
            <Lock size={17} color={palette.text} strokeWidth={2.2} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile settings"
            hitSlop={6}
            onPress={onOpenSettings}
            style={({ pressed }) => [
              styles.avatarBtn,
              {
                backgroundColor: preferences.avatarColor,
                borderColor: palette.border,
              },
              pressed && styles.pressed,
            ]}
          >
            {preferences.avatarUri ? (
              <Image
                source={{ uri: preferences.avatarUri }}
                style={styles.avatarImg}
                resizeMode="cover"
              />
            ) : (
              <Text style={[styles.avatarText, { fontSize: size(13) }]}>
                {preferences.avatarInitials}
              </Text>
            )}
          </Pressable>
        </View>
      </View>

      <View style={styles.greetingBlock}>
        <Text style={[styles.dateText, { color: palette.muted, fontSize: size(12) }]}>
          {dateLabel}
        </Text>
        <Text
          accessibilityRole="header"
          style={[styles.greeting, { color: palette.text, fontSize: size(31) }]}
          numberOfLines={2}
        >
          {greeting}
        </Text>
      </View>

      <View style={styles.quickRow}>
        {quickSpaces.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`Open ${item.label}`}
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.quickTile,
                { backgroundColor: palette.surface, borderColor: palette.border },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.quickTop}>
                <View
                  style={[
                    styles.quickIcon,
                    {
                      backgroundColor: item.highlight
                        ? palette.primaryLight
                        : palette.surfaceSoft,
                    },
                  ]}
                >
                  <Icon
                    size={16}
                    color={item.highlight ? palette.primary : palette.text}
                    strokeWidth={2.2}
                  />
                </View>
                {item.count > 0 ? (
                  <Text
                    style={[
                      styles.quickCount,
                      {
                        color: item.highlight ? palette.primary : palette.muted,
                        fontSize: size(11),
                      },
                    ]}
                  >
                    {item.count}
                  </Text>
                ) : null}
              </View>
              <Text
                style={[styles.quickLabel, { color: palette.text, fontSize: size(12) }]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: '#FFFFFF', fontWeight: '800' },
  greetingBlock: { gap: 2 },
  dateText: { fontWeight: '600', letterSpacing: 0.2 },
  greeting: { fontWeight: '800', letterSpacing: -0.9 },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickTile: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 8,
  },
  quickTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quickIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCount: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  quickLabel: { fontWeight: '700' },
  pressed: { opacity: 0.72 },
});
