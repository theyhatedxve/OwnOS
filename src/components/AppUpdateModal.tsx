import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
} from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { formatMegabytes } from '../logic/updates/githubUpdater';
import type { useAppUpdater } from '../logic/updates/useAppUpdater';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

type UpdaterVM = ReturnType<typeof useAppUpdater>;

function formatReleaseDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function AppUpdateModal({
  visible,
  updater,
  onClose,
}: {
  visible: boolean;
  updater: UpdaterVM;
  onClose: () => void;
}) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const trackBg = isDark ? '#2A203E' : '#E6DDF5';
  const okBg = isDark ? '#122B1E' : '#E6F7ED';
  const okFg = isDark ? '#4ADE80' : '#15803D';
  const errBg = isDark ? '#351420' : '#FEECEC';
  const errFg = isDark ? '#FB7185' : '#BE123C';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const pct = Math.min(100, Math.max(0, Math.round(updater.progress.fraction * 100)));
  const writtenLabel = formatMegabytes(updater.progress.writtenBytes);
  const totalLabel = updater.release
    ? formatMegabytes(updater.release.apkSizeBytes)
    : formatMegabytes(updater.progress.totalBytes);
  const releaseDate = formatReleaseDate(updater.release?.publishedAt ?? null);
  const notes = (updater.release?.releaseNotes ?? '').trim() || 'Performance improvements and bug fixes.';
  const isUpToDate = updater.phase === 'up_to_date';
  const isReady = updater.phase === 'ready_to_install';
  const isChecking = updater.phase === 'checking';
  const isDownloading = updater.phase === 'downloading';
  const isError = updater.phase === 'error';

  const pillBg = isUpToDate || isReady ? okBg : isError ? errBg : isDark ? '#2A1D42' : '#EFE7FC';
  const pillFg = isUpToDate || isReady ? okFg : isError ? errFg : palette.primary;
  const pillLabel = isChecking
    ? 'Checking'
    : isDownloading
      ? 'Downloading'
      : isReady
        ? 'Ready to Install'
        : isUpToDate
          ? 'Up to Date'
          : isError
            ? 'Update Error'
            : 'Update Available';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: palette.surface }]} onPress={() => undefined}>
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.topBar}>
            <View style={styles.spacer} />
            <View style={[styles.pill, { backgroundColor: pillBg }]}>
              <Text style={[styles.pillText, { color: pillFg, fontSize: size(12) }]}>{pillLabel}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={[styles.closeBtn, { backgroundColor: softBg }]}>
              <AppIcon name="x" size={16} color={palette.text} />
            </Pressable>
          </View>

          <View style={styles.body}>
            {isChecking ? (
              <View style={styles.checkingBox}>
                <ActivityIndicator size="large" color={palette.primary} />
                <Text style={[styles.checkingTitle, { color: palette.text, fontSize: size(15) }]}>
                  Checking GitHub releases…
                </Text>
                <Text style={[styles.checkingSub, { color: palette.muted, fontSize: size(12) }]}>
                  Installed v{updater.currentVersion}
                </Text>
              </View>
            ) : (
              <>
                {/* Version Summary */}
                <View style={styles.versionHero}>
                  <View style={[styles.iconBadge, { backgroundColor: pillBg }]}>
                    {isUpToDate || isReady ? (
                      <CheckCircle2 size={24} color={okFg} strokeWidth={2.2} />
                    ) : isError ? (
                      <AlertCircle size={24} color={errFg} strokeWidth={2.2} />
                    ) : (
                      <Download size={24} color={palette.primary} strokeWidth={2.1} />
                    )}
                  </View>
                  <Text style={[styles.releaseTitle, { color: palette.text, fontSize: size(18) }]}>
                    {updater.release?.releaseName || `OwnOS v${updater.release?.latestVersion ?? updater.currentVersion}`}
                  </Text>
                  <View style={styles.versionRow}>
                    <Text style={[styles.verText, { color: palette.muted, fontSize: size(13) }]}>
                      v{updater.currentVersion}
                    </Text>
                    {updater.release?.hasUpdate ? (
                      <>
                        <ArrowRight size={13} color={palette.primary} />
                        <Text style={[styles.verTextNew, { color: palette.primary, fontSize: size(13) }]}>
                          v{updater.release.latestVersion}
                        </Text>
                      </>
                    ) : null}
                    {releaseDate ? (
                      <Text style={[styles.verMeta, { color: palette.muted, fontSize: size(12) }]}>
                        · {releaseDate}
                      </Text>
                    ) : null}
                    {updater.release?.apkSizeBytes ? (
                      <Text style={[styles.verMeta, { color: palette.muted, fontSize: size(12) }]}>
                        · {formatMegabytes(updater.release.apkSizeBytes)}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {/* Brief Release Description */}
                {updater.release ? (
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
                ) : null}

                {/* Download Progress */}
                {isDownloading ? (
                  <View style={styles.progressBox}>
                    <View style={styles.progressTop}>
                      <Text style={[styles.progressLabel, { color: palette.text, fontSize: size(13) }]}>
                        {writtenLabel} of {totalLabel}
                      </Text>
                      <Text style={[styles.progressPct, { color: palette.primary, fontSize: size(13) }]}>
                        {pct}%
                      </Text>
                    </View>
                    <View style={[styles.track, { backgroundColor: trackBg }]}>
                      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: palette.primary }]} />
                    </View>
                  </View>
                ) : null}

                {isError && updater.errorMessage ? (
                  <View style={[styles.errorBox, { backgroundColor: errBg }]}>
                    <Text style={[styles.errorText, { color: errFg, fontSize: size(12) }]}>
                      {updater.errorMessage}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </View>

          <View style={[styles.footer, { borderTopColor: palette.border }]}>
            <Pressable onPress={onClose} style={[styles.secondaryBtn, { backgroundColor: softBg }]}>
              <Text style={[styles.secondaryText, { color: palette.text, fontSize: size(14) }]}>
                {isDownloading ? 'Hide' : isUpToDate ? 'Close' : 'Later'}
              </Text>
            </Pressable>
            {isReady ? (
              <Pressable onPress={() => void updater.installDownloadedApk()} style={[styles.primaryBtn, { backgroundColor: okFg }]}>
                <Text style={[styles.primaryText, { fontSize: size(14) }]}>Install update</Text>
              </Pressable>
            ) : updater.phase === 'available' ? (
              <Pressable onPress={() => void updater.downloadAndInstall()} style={[styles.primaryBtn, { backgroundColor: palette.primary }]}>
                <Text style={[styles.primaryText, { fontSize: size(14) }]}>Download update</Text>
              </Pressable>
            ) : isError ? (
              <Pressable onPress={() => void updater.checkForUpdate()} style={[styles.primaryBtn, { backgroundColor: palette.primary }]}>
                <Text style={[styles.primaryText, { fontSize: size(14) }]}>Retry</Text>
              </Pressable>
            ) : null}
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
  checkingBox: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  checkingTitle: { fontWeight: '700' },
  checkingSub: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  versionHero: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  iconBadge: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  releaseTitle: { fontWeight: '800', textAlign: 'center', letterSpacing: -0.3 },
  versionRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', gap: 5 },
  verText: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  verTextNew: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  verMeta: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  notesCard: { borderRadius: 16, padding: 14, gap: 6 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  notesScroll: { maxHeight: 150 },
  notesText: { lineHeight: 20, fontWeight: '500' },
  progressBox: { gap: 7 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  progressPct: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  errorBox: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  errorText: { fontWeight: '600', lineHeight: 17 },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  secondaryBtn: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontWeight: '700' },
  primaryBtn: { flex: 1.4, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '800' },
});
