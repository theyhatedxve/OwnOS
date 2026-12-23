import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  RefreshCw,
} from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { formatMegabytes } from '../logic/updates/githubUpdater';
import { useAppUpdater } from '../logic/updates/useAppUpdater';
import { scaleFontSize } from '../styles/theme';
import { AppUpdateModal } from './AppUpdateModal';

export function AppUpdateCard() {
  const updater = useAppUpdater();
  const [modalOpen, setModalOpen] = useState(false);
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

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconBox,
            {
              backgroundColor:
                updater.phase === 'up_to_date' || updater.phase === 'ready_to_install'
                  ? okBg
                  : updater.phase === 'error'
                    ? errBg
                    : softBg,
            },
          ]}
        >
          {updater.phase === 'up_to_date' || updater.phase === 'ready_to_install' ? (
            <CheckCircle2 size={18} color={okFg} strokeWidth={2.2} />
          ) : updater.phase === 'error' ? (
            <AlertCircle size={18} color={errFg} strokeWidth={2.2} />
          ) : (
            <Download size={18} color={palette.primary} strokeWidth={2.1} />
          )}
        </View>

        <View style={styles.meta}>
          <Text
            style={[styles.title, { color: palette.text, fontSize: size(14) }]}
            numberOfLines={1}
          >
            {updater.phase === 'checking'
              ? 'Checking GitHub…'
              : updater.phase === 'downloading'
                ? `Downloading v${updater.release?.latestVersion ?? ''}`
                : updater.phase === 'ready_to_install'
                  ? `Ready to install`
                  : updater.phase === 'up_to_date'
                    ? 'Up to date'
                    : 'App updates'}
          </Text>
          <Text
            style={[styles.subtitle, { color: palette.muted, fontSize: size(12) }]}
            numberOfLines={1}
          >
            {updater.phase === 'downloading'
              ? `${writtenLabel} of ${totalLabel}`
              : updater.phase === 'ready_to_install' && updater.release
                ? `Version ${updater.release.latestVersion} downloaded`
                : `Installed v${updater.currentVersion}`}
          </Text>
        </View>

        {updater.phase === 'downloading' ? (
          <Text style={[styles.pctText, { color: palette.primary, fontSize: size(14) }]}>
            {pct}%
          </Text>
        ) : updater.phase === 'ready_to_install' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void updater.installDownloadedApk()}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: okFg },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.actionText, { fontSize: size(12) }]}>Install</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Check and download update from GitHub"
            accessibilityState={{ disabled: updater.isBusy }}
            disabled={updater.isBusy}
            onPress={() => {
              setModalOpen(true);
              void updater.checkForUpdate();
            }}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor:
                  updater.phase === 'up_to_date' ? softBg : palette.primary,
              },
              pressed && styles.pressed,
            ]}
          >
            {updater.phase === 'checking' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : updater.phase === 'up_to_date' ? (
              <>
                <RefreshCw size={12} color={palette.primary} strokeWidth={2.3} />
                <Text style={[styles.actionTextMuted, { color: palette.primary, fontSize: size(12) }]}>
                  Check
                </Text>
              </>
            ) : (
              <Text style={[styles.actionText, { fontSize: size(12) }]}>
                {updater.phase === 'error' ? 'Retry' : 'Update'}
              </Text>
            )}
          </Pressable>
        )}
      </View>

      {updater.phase === 'downloading' ? (
        <View style={[styles.track, { backgroundColor: trackBg }]}>
          <View
            style={[
              styles.fill,
              { width: `${pct}%`, backgroundColor: palette.primary },
            ]}
          />
        </View>
      ) : null}

      {updater.phase === 'error' && updater.errorMessage ? (
        <View style={[styles.errorBox, { backgroundColor: errBg }]}>
          <Text style={[styles.errorText, { color: errFg, fontSize: size(12) }]}>
            {updater.errorMessage}
          </Text>
        </View>
      ) : null}

      <AppUpdateModal
        visible={modalOpen}
        updater={updater}
        onClose={() => setModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 11,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontWeight: '700',
  },
  subtitle: {
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  pctText: {
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 34,
    minWidth: 74,
    paddingHorizontal: 13,
    borderRadius: 999,
  },
  actionText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  actionTextMuted: {
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  errorBox: {
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  errorText: {
    fontWeight: '600',
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.78,
  },
});
