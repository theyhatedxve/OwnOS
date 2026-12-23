import { UPDATE_REPOSITORY } from '../logic/updates/githubUpdater';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  Download,
  Info,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';
import { AppUpdateCard } from './AppUpdateCard';

export type SettingsHubProps = {
  appVersion: string;
  onLockNow: () => void;
};

export function SettingsHub({ appVersion, onLockNow }: SettingsHubProps) {
  const { palette, isDark, preferences } = usePreferences();
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const prefRows = [
    {
      key: 'appearance',
      title: 'Appearance',
      value: `${isDark ? 'Dark' : 'Light'} · ${preferences.fontSize}`,
      bg: isDark ? '#3B2D12' : '#FEF3C7',
      color: isDark ? '#FBBF24' : '#B45309',
      route: '/settings/appearance' as const,
    },
    {
      key: 'security',
      title: 'Security',
      value: `Lock in ${preferences.autoLockMinutes}m`,
      bg: isDark ? '#122B1E' : '#E6F7ED',
      color: isDark ? '#4ADE80' : '#15803D',
      route: '/settings/security' as const,
    },
  ];

  const systemRows = [
    {
      key: 'data',
      title: 'Data',
      value: 'Backup & CSV',
      bg: isDark ? '#172554' : '#EFF6FF',
      color: isDark ? '#60A5FA' : '#2563EB',
      route: '/settings/data' as const,
    },
    {
      key: 'about',
      title: 'About',
      value: `v${appVersion}`,
      bg: isDark ? '#27272A' : '#F4F4F5',
      color: isDark ? '#D4D4D8' : '#52525B',
      route: '/settings/about' as const,
    },
  ];

  function renderIcon(key: string, color: string) {
    if (key === 'appearance') {
      return isDark ? (
        <Moon size={18} color={color} strokeWidth={2.1} />
      ) : (
        <Sun size={18} color={color} strokeWidth={2.1} />
      );
    }
    if (key === 'security') return <ShieldCheck size={18} color={color} strokeWidth={2.1} />;
    if (key === 'data') return <Download size={18} color={color} strokeWidth={2.1} />;
    return <Info size={18} color={color} strokeWidth={2.1} />;
  }

  return (
    <View style={styles.wrap}>
      {/* Profile Hero Card */}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/settings/account')}
        style={({ pressed }) => [styles.profileCard, pressed && styles.pressed]}
      >
        <View
          style={[
            styles.avatar,
            { backgroundColor: preferences.avatarColor },
          ]}
        >
          {preferences.avatarUri ? (
            <Image
              source={{ uri: preferences.avatarUri }}
              style={styles.avatarImg}
              resizeMode="cover"
            />
          ) : (
            <Text style={[styles.avatarText, { fontSize: size(18) }]}>
              {preferences.avatarInitials}
            </Text>
          )}
        </View>
        <View style={styles.profileMeta}>
          <Text style={[styles.profileName, { fontSize: size(18) }]} numberOfLines={1}>
            {preferences.displayName}
          </Text>
          <Text style={[styles.profileSub, { fontSize: size(12) }]} numberOfLines={1}>
            Encrypted local vault
          </Text>
        </View>
        <View style={styles.editPill}>
          <Text style={[styles.editText, { fontSize: size(12) }]}>Edit</Text>
          <ChevronRight size={14} color="#FFFFFF" strokeWidth={2.3} />
        </View>
      </Pressable>

      {/* Preferences Group */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          PREFERENCES
        </Text>
        <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          {prefRows.map((row, idx) => (
            <View key={row.key}>
              {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push(row.route)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={[styles.iconBox, { backgroundColor: row.bg }]}>
                  {renderIcon(row.key, row.color)}
                </View>
                <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(15) }]}>
                  {row.title}
                </Text>
                <Text style={[styles.rowValue, { color: palette.muted, fontSize: size(13) }]}>
                  {row.value}
                </Text>
                <ChevronRight size={16} color={palette.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      </View>

      {/* Workspace Group */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          WORKSPACE
        </Text>
        <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          {systemRows.map((row, idx) => (
            <View key={row.key}>
              {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push(row.route)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={[styles.iconBox, { backgroundColor: row.bg }]}>
                  {renderIcon(row.key, row.color)}
                </View>
                <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(15) }]}>
                  {row.title}
                </Text>
                <Text style={[styles.rowValue, { color: palette.muted, fontSize: size(13) }]}>
                  {row.value}
                </Text>
                <ChevronRight size={16} color={palette.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      </View>

      {UPDATE_REPOSITORY ? (
        <View style={styles.section}>
          <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
            UPDATES
          </Text>
          <AppUpdateCard />
        </View>
      ) : null}

      {/* Lock Session */}
      <Pressable
        accessibilityRole="button"
        onPress={onLockNow}
        style={({ pressed }) => [
          styles.lockRow,
          { backgroundColor: palette.surface, borderColor: palette.border },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: palette.primaryLight }]}>
          <Lock size={18} color={palette.primary} strokeWidth={2.1} />
        </View>
        <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(15) }]}>
          Lock OwnOS
        </Text>
        <ChevronRight size={16} color={palette.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 18 },
  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: 13,
    backgroundColor: '#111318', borderRadius: 22, padding: 16,
  },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: '#FFFFFF', fontWeight: '800' },
  profileMeta: { flex: 1, gap: 2 },
  profileName: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.3 },
  profileSub: { color: 'rgba(255,255,255,0.68)', fontWeight: '500' },
  editPill: {
    flexDirection: 'row', alignItems: 'center', gap: 2,
    backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999,
  },
  editText: { color: '#FFFFFF', fontWeight: '700' },
  section: { gap: 8 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 2 },
  group: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 62 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 56 },
  iconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { flex: 1, fontWeight: '600' },
  rowValue: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  lockRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, minHeight: 56,
  },
  pressed: { opacity: 0.74 },
});
