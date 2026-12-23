import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { ExternalLink } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';

export type SettingsAboutSectionProps = {
  appVersion: string;
  repoUrl: string | null;
};

export function SettingsAboutSection({
  appVersion,
  repoUrl,
}: SettingsAboutSectionProps) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const infoRows = [
    { label: 'Version', value: `v${appVersion}` },
    { label: 'Developer', value: 'Christian Dave' },
    { label: 'Storage', value: 'Encrypted on device' },
  ];

  return (
    <View style={styles.wrap}>
      {/* Clean Identity Hero */}
      <View style={styles.hero}>
        <View style={styles.iconFrame}>
          <Image
            source={require('../../assets/OwnOS/app/OwnOS-icon.png')}
            style={styles.iconImg}
            resizeMode="cover"
          />
        </View>
        <Text style={[styles.appName, { fontSize: size(22) }]}>OwnOS</Text>
        <View style={styles.versionPill}>
          <Text style={[styles.versionText, { fontSize: size(12) }]}>
            v{appVersion}
          </Text>
        </View>
        <Text style={[styles.tagline, { fontSize: size(13) }]}>
          Local-first encrypted vault, tasks, notes, calendar &amp; budget.
        </Text>
      </View>

      {/* Details Group */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          DETAILS
        </Text>
        <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          {infoRows.map((row, idx) => (
            <View key={row.label}>
              {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
              <View style={styles.row}>
                <Text style={[styles.rowLabel, { color: palette.text, fontSize: size(14) }]}>
                  {row.label}
                </Text>
                <Text style={[styles.rowValue, { color: palette.muted, fontSize: size(14) }]}>
                  {row.value}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {repoUrl ? (
        <View style={styles.section}>
          <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
            PROJECT
          </Text>
          <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(repoUrl)}
              style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
            >
              <View style={[styles.linkIcon, { backgroundColor: softBg }]}>
                <ExternalLink size={16} color={palette.primary} strokeWidth={2.1} />
              </View>
              <View style={styles.linkMeta}>
                <Text style={[styles.rowLabel, { color: palette.text, fontSize: size(14) }]}>
                  GitHub repository
                </Text>
                <Text style={[styles.linkSub, { color: palette.muted, fontSize: size(12) }]}>
                  Source code, releases &amp; docs
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      ) : null}

      <Text style={[styles.copyright, { color: palette.muted, fontSize: size(12) }]}>
        © 2026 OwnOS
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 18 },
  hero: {
    backgroundColor: '#242151',
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  iconFrame: {
    width: 64,
    height: 64,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    marginBottom: 4,
  },
  iconImg: { width: '100%', height: '100%' },
  appName: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.4 },
  versionPill: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  versionText: { color: '#FFFFFF', fontWeight: '700', fontVariant: ['tabular-nums'] },
  tagline: {
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 260,
    marginTop: 2,
  },
  section: { gap: 8 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 2 },
  group: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 50,
  },
  rowLabel: { fontWeight: '600' },
  rowValue: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  linkIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  linkMeta: { flex: 1, gap: 1 },
  linkSub: { fontWeight: '500' },
  copyright: { textAlign: 'center', fontWeight: '500', paddingTop: 4 },
  pressed: { opacity: 0.74 },
});
