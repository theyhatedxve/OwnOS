import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ArrowRight, Download } from 'lucide-react-native';

import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  UPDATE_REPOSITORY,
  fetchLatestGitHubRelease,
  formatMegabytes,
  type ReleaseUpdateInfo,
} from '../logic/updates/githubUpdater';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

export function UpdateAvailablePrompt() {
  const { status } = useAuth();
  const { palette, isDark, preferences } = usePreferences();
  const [release, setRelease] = useState<ReleaseUpdateInfo | null>(null);
  const [visible, setVisible] = useState(false);
  const checkedRef = useRef(false);

  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  useEffect(() => {
    if (!UPDATE_REPOSITORY || status !== 'unlocked' || checkedRef.current) return;
    checkedRef.current = true;
    let active = true;

    void fetchLatestGitHubRelease().then((res) => {
      if (!active || !res.ok || !res.data.hasUpdate) return;
      setRelease(res.data);
      setVisible(true);
    });

    return () => {
      active = false;
    };
  }, [status]);

  if (!visible || !release) return null;

  const notes =
    release.releaseNotes.trim() || 'Performance improvements and bug fixes.';

  function handleGoToSettings() {
    setVisible(false);
    router.push('/settings');
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => setVisible(false)}
    >
      <Pressable style={styles.backdrop} onPress={() => setVisible(false)}>
        <Pressable
          style={[styles.sheet, { backgroundColor: palette.surface }]}
          onPress={() => undefined}
        >
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.topBar}>
            <View style={styles.spacer} />
            <View style={[styles.pill, { backgroundColor: isDark ? '#2A1D42' : '#EFE7FC' }]}>
              <Text style={[styles.pillText, { color: palette.primary, fontSize: size(12) }]}>
                Update Available
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={() => setVisible(false)}
              style={[styles.closeBtn, { backgroundColor: softBg }]}
            >
              <AppIcon name="x" size={16} color={palette.text} />
            </Pressable>
          </View>

          <View style={styles.body}>
            <View style={styles.hero}>
              <View style={[styles.iconBadge, { backgroundColor: isDark ? '#2A1D42' : '#EFE7FC' }]}>
                <Download size={24} color={palette.primary} strokeWidth={2.1} />
              </View>
              <Text style={[styles.title, { color: palette.text, fontSize: size(18) }]}>
                {release.releaseName || `OwnOS v${release.latestVersion}`}
              </Text>
              <View style={styles.verRow}>
                <Text style={[styles.verOld, { color: palette.muted, fontSize: size(13) }]}>
                  v{release.currentVersion}
                </Text>
                <ArrowRight size={13} color={palette.primary} />
                <Text style={[styles.verNew, { color: palette.primary, fontSize: size(13) }]}>
                  v{release.latestVersion}
                </Text>
                {release.apkSizeBytes > 0 ? (
                  <Text style={[styles.verMeta, { color: palette.muted, fontSize: size(12) }]}>
                    · {formatMegabytes(release.apkSizeBytes)}
                  </Text>
                ) : null}
              </View>
            </View>

            <View style={[styles.notesCard, { backgroundColor: softBg }]}>
              <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(10) }]}>
                WHAT&apos;S NEW
              </Text>
              <ScrollView style={styles.notesScroll} showsVerticalScrollIndicator={false}>
                <Text style={[styles.notesText, { color: palette.text, fontSize: size(13) }]}>
                  {notes}
                </Text>
              </ScrollView>
            </View>
          </View>

          <View style={[styles.footer, { borderTopColor: palette.border }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setVisible(false)}
              style={[styles.secondaryBtn, { backgroundColor: softBg }]}
            >
              <Text style={[styles.secondaryText, { color: palette.text, fontSize: size(14) }]}>
                Later
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleGoToSettings}
              style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
            >
              <Text style={[styles.primaryText, { fontSize: size(14) }]}>
                Go to Settings
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(19, 10, 34, 0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, marginTop: 10 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
  spacer: { width: 34 },
  pill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  pillText: { fontWeight: '800' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14, gap: 14 },
  hero: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  iconBadge: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '800', textAlign: 'center', letterSpacing: -0.3 },
  verRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  verOld: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  verNew: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  verMeta: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  notesCard: { borderRadius: 16, padding: 14, gap: 6 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  notesScroll: { maxHeight: 140 },
  notesText: { lineHeight: 20, fontWeight: '500' },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  secondaryBtn: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontWeight: '700' },
  primaryBtn: { flex: 1.4, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '800' },
});
