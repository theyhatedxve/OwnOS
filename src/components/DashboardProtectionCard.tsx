import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Circle } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';

export type ProtectionCheckItem = {
  label: string;
  detail: string;
  ready: boolean;
  onPress: () => void;
};

export type DashboardProtectionCardProps = {
  checks: ProtectionCheckItem[];
  readyCount: number;
  onOpenBackup: () => void;
};

export function DashboardProtectionCard({
  checks,
  readyCount,
  onOpenBackup,
}: DashboardProtectionCardProps) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const readyFg = isDark ? '#4ADE80' : '#15803D';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const total = Math.max(1, checks.length);
  const progressPct = Math.round((readyCount / total) * 100);
  const allReady = readyCount === checks.length;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          VAULT PROTECTION
        </Text>
        <Text
          style={[
            styles.statusMeta,
            { color: allReady ? readyFg : palette.muted, fontSize: size(11) },
          ]}
        >
          {readyCount}/{checks.length} ready
        </Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.progressWrap}>
          <View style={[styles.track, { backgroundColor: softBg }]}>
            <View
              style={[
                styles.fill,
                { width: `${progressPct}%`, backgroundColor: allReady ? readyFg : palette.primary },
              ]}
            />
          </View>
        </View>

        {checks.map((item, idx) => (
          <View key={item.label}>
            {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
            <Pressable
              accessibilityRole="button"
              onPress={item.onPress}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              {item.ready ? (
                <CheckCircle2 size={17} color={readyFg} strokeWidth={2.2} />
              ) : (
                <Circle size={17} color={palette.muted} strokeWidth={2} />
              )}
              <Text style={[styles.label, { color: palette.text, fontSize: size(14) }]} numberOfLines={1}>
                {item.label}
              </Text>
              <Text style={[styles.detail, { color: palette.muted, fontSize: size(12) }]} numberOfLines={1}>
                {item.detail}
              </Text>
            </Pressable>
          </View>
        ))}

        <View style={styles.ctaWrap}>
          <Pressable
            accessibilityRole="button"
            onPress={onOpenBackup}
            style={({ pressed }) => [
              styles.backupBtn,
              { backgroundColor: softBg },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.backupText, { color: palette.primary, fontSize: size(13) }]}>
              Create backup
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  statusMeta: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  progressWrap: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 8 },
  track: { height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 43 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  label: { flex: 1, fontWeight: '600' },
  detail: { fontWeight: '500' },
  ctaWrap: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 14 },
  backupBtn: { minHeight: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  backupText: { fontWeight: '800' },
  pressed: { opacity: 0.72 },
});
