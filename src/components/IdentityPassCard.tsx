import { Image, StyleSheet, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

type Props = {
  displayName: string;
  initials: string;
  avatarColor: string;
  avatarUri: string | null;
  compact?: boolean;
};

export function IdentityPassCard({
  displayName,
  initials,
  avatarColor,
  avatarUri,
  compact = false,
}: Props) {
  const { palette, preferences } = usePreferences();
  const s = (n: number) => scaleFontSize(n, preferences.largeText);
  const shownName = displayName.trim() || 'Your Name';

  if (compact) {
    return (
      <View
        style={[
          styles.compactPass,
          { backgroundColor: palette.heroBg, borderColor: palette.heroBorder },
        ]}
      >
        <View style={[styles.compactAvatar, { backgroundColor: avatarColor }]}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.fill} resizeMode="cover" />
          ) : (
            <Text style={[styles.compactInitials, { fontSize: s(14) }]}>
              {initials}
            </Text>
          )}
        </View>
        <View style={styles.compactMeta}>
          <Text
            style={[styles.compactName, { color: palette.heroText, fontSize: s(15) }]}
            numberOfLines={1}
          >
            {shownName}
          </Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: palette.success }]} />
            <Text style={[styles.compactSub, { color: palette.heroMuted, fontSize: s(11) }]}>
              Local encrypted profile
            </Text>
          </View>
        </View>
        <View style={[styles.chipTag, { backgroundColor: palette.heroSurface }]}>
          <AppIcon name="lock" size={12} color={palette.primary} />
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.pass,
        { backgroundColor: palette.heroBg, borderColor: palette.heroBorder },
      ]}
    >
      <View style={[styles.orbitLine, { borderColor: 'rgba(255,255,255,0.08)' }]} />
      <View style={[styles.accentCorner, { backgroundColor: palette.primary }]} />

      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <AppIcon name="lock" size={12} color={palette.primary} />
          <Text style={[styles.brandText, { color: palette.heroMuted, fontSize: s(11) }]}>
            OWNOS
          </Text>
        </View>
        <View style={[styles.livePill, { backgroundColor: palette.heroSurface }]}>
          <View style={[styles.statusDot, { backgroundColor: palette.success }]} />
          <Text style={[styles.liveText, { color: palette.heroText, fontSize: s(10) }]}>
            OFFLINE
          </Text>
        </View>
      </View>

      <View style={styles.identityRow}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: avatarColor, borderColor: palette.heroBorder },
          ]}
        >
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.fill} resizeMode="cover" />
          ) : (
            <Text style={[styles.initials, { fontSize: s(22) }]}>{initials}</Text>
          )}
        </View>

        <View style={styles.identityMeta}>
          <Text
            style={[
              styles.name,
              {
                color: displayName.trim() ? palette.heroText : palette.heroMuted,
                fontSize: s(22),
              },
            ]}
            numberOfLines={1}
          >
            {shownName}
          </Text>
          <Text style={[styles.role, { color: palette.heroMuted, fontSize: s(12) }]}>
            Private device space
          </Text>
        </View>
      </View>

      <View style={[styles.bottomStrip, { borderTopColor: 'rgba(255,255,255,0.09)' }]}>
        <Text style={[styles.metaLabel, { color: palette.heroMuted, fontSize: s(11) }]}>
          Zero cloud sync
        </Text>
        <Text style={[styles.metaCode, { color: palette.heroText, fontSize: s(11) }]}>
          AES-256 · LOCAL
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pass: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 18,
    overflow: 'hidden',
  },
  orbitLine: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 1,
    right: -68,
    top: -64,
  },
  accentCorner: {
    position: 'absolute',
    left: 0,
    top: 22,
    width: 3,
    height: 28,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandText: { fontWeight: '800', letterSpacing: 1.4 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  liveText: { fontWeight: '800', letterSpacing: 0.7 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: { width: '100%', height: '100%' },
  initials: { color: '#FFFFFF', fontWeight: '800', letterSpacing: 0.4 },
  identityMeta: { flex: 1, gap: 2 },
  name: { fontWeight: '800', letterSpacing: -0.5 },
  role: { fontWeight: '500' },
  bottomStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  metaLabel: { fontWeight: '500' },
  metaCode: { fontWeight: '700', letterSpacing: 0.8, fontVariant: ['tabular-nums'] },
  compactPass: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
  },
  compactAvatar: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  compactInitials: { color: '#FFFFFF', fontWeight: '800' },
  compactMeta: { flex: 1, gap: 1 },
  compactName: { fontWeight: '800', letterSpacing: -0.2 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  compactSub: { fontWeight: '500' },
  chipTag: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
