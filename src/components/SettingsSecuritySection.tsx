import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  RefreshCw,
} from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';

const AUTO_LOCK_PRESETS = [1, 5, 15, 30] as const;

export type SettingsSecuritySectionProps = {
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  securityBusy: boolean;
  recoveryPassword: string;
  generatedRecovery: string | null;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  onChangeRecoveryPassword: (v: string) => void;
  onChangeCurrentPassword: (v: string) => void;
  onChangeNewPassword: (v: string) => void;
  onChangeConfirmPassword: (v: string) => void;
  onToggleBiometrics: (enabled: boolean) => void;
  onSetMaskNotifications: (enabled: boolean) => void;
  onRegenerateRecovery: () => void;
  onChangeMasterPassword: () => void;
  onLockNow: () => void;
};

export function SettingsSecuritySection(p: SettingsSecuritySectionProps) {
  const { palette, isDark, preferences, updatePreferences } = usePreferences();
  const [openPanel, setOpenPanel] = useState<'recovery' | 'password' | null>(null);

  const softBg = palette.surfaceSoft;
  const trackBg = isDark ? '#262D3B' : '#E2DFD7';
  const activeBg = isDark ? '#2A1D42' : '#EFE7FC';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const togglePanel = (target: 'recovery' | 'password') =>
    setOpenPanel((prev) => (prev === target ? null : target));

  return (
    <View style={styles.wrap}>
      {/* Auto-Lock */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          AUTO-LOCK
        </Text>
        <View style={[styles.cardPad, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={[styles.segTrack, { backgroundColor: softBg }]}>
            {AUTO_LOCK_PRESETS.map((mins) => {
              const active = preferences.autoLockMinutes === mins;
              return (
                <Pressable
                  key={mins}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => void updatePreferences({ autoLockMinutes: mins })}
                  style={[styles.segBtn, active && { backgroundColor: isDark ? palette.primary : palette.heroBg }]}
                >
                  <Text
                    style={[
                      styles.segText,
                      { color: active ? '#FFFFFF' : palette.text, fontSize: size(13) },
                    ]}
                  >
                    {mins}m
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Protection Switches */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          PROTECTION
        </Text>
        <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: softBg }]}>
              <ClipboardCheck size={17} color={palette.primary} strokeWidth={2.1} />
            </View>
            <View style={styles.rowMeta}>
              <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}>Clipboard safety</Text>
              <Text style={[styles.rowSub, { color: palette.muted, fontSize: size(12) }]}>Auto-clear copied secrets after 30s</Text>
            </View>
            <Switch value={preferences.clipboardClearSeconds > 0} onValueChange={(v) => void updatePreferences({ clipboardClearSeconds: v ? 30 : 0 })} trackColor={{ false: trackBg, true: palette.primary }} thumbColor="#FFFFFF" />
          </View>

          {p.biometricAvailable ? (
            <>
              <View style={[styles.divider, { borderTopColor: palette.border }]} />
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: softBg }]}>
                  <Fingerprint size={17} color={palette.primary} strokeWidth={2.1} />
                </View>
                <View style={styles.rowMeta}>
                  <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}>Biometric unlock</Text>
                  <Text style={[styles.rowSub, { color: palette.muted, fontSize: size(12) }]}>Pair with your master password</Text>
                </View>
                <Switch value={p.biometricEnabled} onValueChange={p.onToggleBiometrics} trackColor={{ false: trackBg, true: palette.primary }} thumbColor="#FFFFFF" />
              </View>
            </>
          ) : null}

          <View style={[styles.divider, { borderTopColor: palette.border }]} />
          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: softBg }]}>
              <EyeOff size={17} color={palette.primary} strokeWidth={2.1} />
            </View>
            <View style={styles.rowMeta}>
              <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}>Mask reminder text</Text>
              <Text style={[styles.rowSub, { color: palette.muted, fontSize: size(12) }]}>Hide titles on lock-screen alerts</Text>
            </View>
            <Switch value={preferences.maskNotifications} onValueChange={p.onSetMaskNotifications} trackColor={{ false: trackBg, true: palette.primary }} thumbColor="#FFFFFF" />
          </View>
        </View>
      </View>

      {/* Expandable Credentials Group */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          CREDENTIALS
        </Text>
        <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => togglePanel('recovery')}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={[styles.iconBox, { backgroundColor: softBg }]}>
              <RefreshCw size={16} color={palette.primary} strokeWidth={2.1} />
            </View>
            <View style={styles.rowMeta}>
              <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}>Recovery code</Text>
              <Text style={[styles.rowSub, { color: palette.muted, fontSize: size(12) }]}>Generate a new backup code</Text>
            </View>
            {openPanel === 'recovery' ? <ChevronDown size={17} color={palette.muted} /> : <ChevronRight size={17} color={palette.muted} />}
          </Pressable>

          {openPanel === 'recovery' ? (
            <View style={styles.expandBody}>
              <TextInput
                value={p.recoveryPassword}
                onChangeText={p.onChangeRecoveryPassword}
                placeholder="Enter master password"
                placeholderTextColor={palette.muted}
                secureTextEntry
                style={[styles.input, { backgroundColor: softBg, color: palette.text, fontSize: size(14) }]}
              />
              <Pressable
                disabled={p.securityBusy}
                onPress={p.onRegenerateRecovery}
                style={({ pressed }) => [styles.secBtn, { backgroundColor: activeBg }, pressed && styles.pressed]}
              >
                <Text style={[styles.secBtnText, { color: palette.primary, fontSize: size(13) }]}>
                  Regenerate recovery code
                </Text>
              </Pressable>
              {p.generatedRecovery ? (
                <View style={[styles.codeBox, { backgroundColor: isDark ? '#122B1E' : '#E6F7ED' }]}>
                  <Text style={[styles.codeLabel, { color: isDark ? '#4ADE80' : '#15803D', fontSize: size(10) }]}>
                    SAVE THIS CODE
                  </Text>
                  <Text selectable style={[styles.codeValue, { color: palette.text, fontSize: size(16) }]}>
                    {p.generatedRecovery}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={[styles.divider, { borderTopColor: palette.border }]} />

          <Pressable
            accessibilityRole="button"
            onPress={() => togglePanel('password')}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={[styles.iconBox, { backgroundColor: softBg }]}>
              <KeyRound size={16} color={palette.primary} strokeWidth={2.1} />
            </View>
            <View style={styles.rowMeta}>
              <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}>Master password</Text>
              <Text style={[styles.rowSub, { color: palette.muted, fontSize: size(12) }]}>Change your vault password</Text>
            </View>
            {openPanel === 'password' ? <ChevronDown size={17} color={palette.muted} /> : <ChevronRight size={17} color={palette.muted} />}
          </Pressable>

          {openPanel === 'password' ? (
            <View style={styles.expandBody}>
              <TextInput
                value={p.currentPassword}
                onChangeText={p.onChangeCurrentPassword}
                placeholder="Current password"
                placeholderTextColor={palette.muted}
                secureTextEntry
                style={[styles.input, { backgroundColor: softBg, color: palette.text, fontSize: size(14) }]}
              />
              <TextInput
                value={p.newPassword}
                onChangeText={p.onChangeNewPassword}
                placeholder="New password (min 8 chars)"
                placeholderTextColor={palette.muted}
                secureTextEntry
                style={[styles.input, { backgroundColor: softBg, color: palette.text, fontSize: size(14) }]}
              />
              <TextInput
                value={p.confirmPassword}
                onChangeText={p.onChangeConfirmPassword}
                placeholder="Confirm new password"
                placeholderTextColor={palette.muted}
                secureTextEntry
                style={[styles.input, { backgroundColor: softBg, color: palette.text, fontSize: size(14) }]}
              />
              <Pressable
                disabled={p.securityBusy}
                onPress={p.onChangeMasterPassword}
                style={({ pressed }) => [styles.priBtn, { backgroundColor: palette.primary }, pressed && styles.pressed]}
              >
                <Text style={[styles.priBtnText, { fontSize: size(14) }]}>Update password</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      {/* Lock Now */}
      <Pressable
        accessibilityRole="button"
        onPress={p.onLockNow}
        style={({ pressed }) => [styles.lockBtn, { backgroundColor: activeBg }, pressed && styles.pressed]}
      >
        <Lock size={16} color={palette.primary} strokeWidth={2.2} />
        <Text style={[styles.lockText, { color: palette.primary, fontSize: size(14) }]}>
          Lock OwnOS now
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  section: { gap: 8 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 2 },
  cardPad: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 10 },
  segTrack: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  segBtn: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segText: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  group: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 62 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  iconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowMeta: { flex: 1, gap: 1 },
  rowTitle: { fontWeight: '700' },
  rowSub: { fontWeight: '500' },
  expandBody: { paddingHorizontal: 14, paddingBottom: 14, gap: 9 },
  input: { borderRadius: 12, paddingHorizontal: 12, minHeight: 46, fontWeight: '600' },
  secBtn: { minHeight: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secBtnText: { fontWeight: '800' },
  priBtn: { minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  priBtnText: { color: '#FFFFFF', fontWeight: '800' },
  codeBox: { borderRadius: 12, padding: 12, gap: 4, alignItems: 'center' },
  codeLabel: { fontWeight: '700', letterSpacing: 0.8 },
  codeValue: { fontWeight: '800', letterSpacing: 1.5, fontVariant: ['tabular-nums'] },
  lockBtn: { minHeight: 48, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  lockText: { fontWeight: '800' },
  pressed: { opacity: 0.74 },
});
