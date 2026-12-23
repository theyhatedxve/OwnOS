import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Copy, RefreshCw } from 'lucide-react-native';

import { AppIcon } from '../components/AppIcon';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  MAX_GENERATED_LENGTH,
  MIN_GENERATED_LENGTH,
} from '../logic/vault/passwordGenerator';
import {
  usePasswordGenerator,
  type PasswordStrength,
} from '../logic/vault/usePasswordGenerator';
import { scaleFontSize } from '../styles/theme';

const PRESET_LENGTHS = [12, 16, 20, 32] as const;

export function PasswordGeneratorScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedPasswordGeneratorScreen /> : null;
}

function strengthColor(tone: PasswordStrength['tone']): string {
  if (tone === 'purple') return '#C084FC';
  if (tone === 'emerald') return '#4ADE80';
  if (tone === 'blue') return '#60A5FA';
  if (tone === 'amber') return '#FBBF24';
  return '#FB7185';
}

function UnlockedPasswordGeneratorScreen() {
  const vm = usePasswordGenerator();
  const { palette, isDark, preferences } = usePreferences();
  const [trackWidth, setTrackWidth] = useState(0);

  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const btnBg = isDark ? '#1D162B' : '#FFFFFF';
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const trackBg = isDark ? '#2A203E' : '#E6DDF5';

  const lengthRatio =
    (vm.length - MIN_GENERATED_LENGTH) /
    (MAX_GENERATED_LENGTH - MIN_GENERATED_LENGTH);
  const lengthPct = `${Math.round(lengthRatio * 100)}%` as const;
  const barColor = strengthColor(vm.strength.tone);

  function handleTrackTouch(e: GestureResponderEvent) {
    if (trackWidth <= 0) return;
    const x = Math.max(0, Math.min(trackWidth, e.nativeEvent.locationX));
    const frac = x / trackWidth;
    vm.setLength(
      MIN_GENERATED_LENGTH + frac * (MAX_GENERATED_LENGTH - MIN_GENERATED_LENGTH)
    );
  }

  const toggleRows = [
    { key: 'upper', label: 'Uppercase', hint: 'A-Z', value: vm.uppercase, onToggle: vm.toggleUppercase },
    { key: 'lower', label: 'Lowercase', hint: 'a-z', value: vm.lowercase, onToggle: vm.toggleLowercase },
    { key: 'digits', label: 'Numbers', hint: '0-9', value: vm.digits, onToggle: vm.toggleDigits },
    { key: 'symbols', label: 'Symbols', hint: '!@#', value: vm.symbols, onToggle: vm.toggleSymbols },
  ];

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      {/* Open-Canvas Header */}
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={vm.goBack}
          style={({ pressed }) => [styles.circleBtn, { backgroundColor: btnBg, borderColor: palette.border }, pressed && styles.pressed]}
        >
          <AppIcon name="arrow-left" size={20} color={palette.text} />
        </Pressable>
        <Text accessibilityRole="header" style={[styles.title, { color: palette.text, fontSize: size(22) }]}>
          Password
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Clean Output Hero */}
        <View style={styles.hero}>
          <View style={styles.strengthRow}>
            <View style={styles.strengthTrack}>
              <View
                style={[
                  styles.strengthFill,
                  { width: `${Math.round(vm.strength.ratio * 100)}%`, backgroundColor: barColor },
                ]}
              />
            </View>
            <Text style={[styles.strengthLabel, { color: barColor, fontSize: size(12) }]}>
              {vm.strength.label}
            </Text>
          </View>

          <Text selectable style={[styles.passwordText, { fontSize: size(22) }]}>
            {vm.password || 'Generating…'}
          </Text>

          <View style={styles.heroActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Copy password"
              onPress={() => void vm.copyPassword()}
              style={({ pressed }) => [styles.copyBtn, vm.copied && styles.copyBtnCopied, pressed && styles.pressed]}
            >
              {vm.copied ? <Check size={17} color="#FFFFFF" strokeWidth={2.5} /> : <Copy size={17} color="#2B0D4F" strokeWidth={2.2} />}
              <Text style={[styles.copyText, vm.copied && { color: '#FFFFFF' }, { fontSize: size(14) }]}>
                {vm.copied ? 'Copied' : 'Copy'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Regenerate password"
              onPress={() => void vm.regenerate()}
              style={({ pressed }) => [styles.regenBtn, pressed && styles.pressed]}
            >
              <RefreshCw size={16} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={[styles.regenText, { fontSize: size(14) }]}>Regenerate</Text>
            </Pressable>
          </View>
        </View>

        {vm.error ? (
          <View style={[styles.errorBanner, { backgroundColor: isDark ? '#351420' : '#FEECEC' }]}>
            <Text style={{ color: isDark ? '#FB7185' : '#BE123C', fontWeight: '600', fontSize: size(13) }}>
              {vm.error}
            </Text>
          </View>
        ) : null}

        {/* Length Card */}
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.lengthHeader}>
            <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
              LENGTH
            </Text>
            <Text style={[styles.lengthValue, { color: palette.text, fontSize: size(15) }]}>
              {vm.length} chars
            </Text>
          </View>

          <View style={styles.sliderRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease length"
              onPress={() => vm.setLength(vm.length - 1)}
              style={({ pressed }) => [styles.stepBtn, { backgroundColor: softBg }, pressed && styles.pressed]}
            >
              <AppIcon name="minus" size={16} color={palette.primary} />
            </Pressable>

            <View
              style={styles.trackTouch}
              onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={handleTrackTouch}
              onResponderMove={handleTrackTouch}
            >
              <View style={[styles.track, { backgroundColor: trackBg }]}>
                <View style={[styles.trackFill, { width: lengthPct, backgroundColor: palette.primary }]} />
                <View style={[styles.thumb, { left: lengthPct, backgroundColor: palette.primary }]} />
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase length"
              onPress={() => vm.setLength(vm.length + 1)}
              style={({ pressed }) => [styles.stepBtn, { backgroundColor: softBg }, pressed && styles.pressed]}
            >
              <AppIcon name="plus" size={16} color={palette.primary} />
            </Pressable>
          </View>

          <View style={styles.presetRow}>
            {PRESET_LENGTHS.map((preset) => {
              const active = vm.length === preset;
              return (
                <Pressable
                  key={preset}
                  onPress={() => vm.setLength(preset)}
                  style={[styles.presetPill, { backgroundColor: active ? '#2B0D4F' : softBg }]}
                >
                  <Text style={[styles.presetText, { color: active ? '#FFFFFF' : palette.text, fontSize: size(13) }]}>
                    {preset}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Character Toggles Card */}
        <View style={[styles.groupCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          {toggleRows.map((row, idx) => (
            <View key={row.key}>
              {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <Text style={[styles.toggleTitle, { color: palette.text, fontSize: size(14) }]}>{row.label}</Text>
                  <View style={[styles.hintPill, { backgroundColor: softBg }]}>
                    <Text style={[styles.hintText, { color: palette.muted, fontSize: size(11) }]}>{row.hint}</Text>
                  </View>
                </View>
                <Switch
                  value={row.value}
                  onValueChange={row.onToggle}
                  trackColor={{ false: trackBg, true: palette.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          ))}
        </View>

        {/* Primary CTA */}
        <Pressable
          accessibilityRole="button"
          onPress={vm.useInNewCredential}
          style={({ pressed }) => [styles.useBtn, { backgroundColor: palette.primary }, pressed && styles.pressed]}
        >
          <AppIcon name="plus" size={18} color="#FFFFFF" />
          <Text style={[styles.useBtnText, { fontSize: size(15) }]}>
            Use in new credential
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 },
  circleBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontWeight: '800', letterSpacing: -0.4 },
  content: { paddingHorizontal: 16, paddingBottom: 40, gap: 14 },
  hero: { backgroundColor: '#2B0D4F', borderRadius: 22, padding: 18, gap: 16 },
  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  strengthTrack: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.16)', overflow: 'hidden' },
  strengthFill: { height: '100%', borderRadius: 3 },
  strengthLabel: { fontWeight: '800' },
  passwordText: { color: '#FFFFFF', fontWeight: '700', letterSpacing: 1, lineHeight: 30, fontVariant: ['tabular-nums'] },
  heroActions: { flexDirection: 'row', gap: 10 },
  copyBtn: { flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  copyBtnCopied: { backgroundColor: '#16A34A' },
  copyText: { color: '#2B0D4F', fontWeight: '800' },
  regenBtn: { flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  regenText: { color: '#FFFFFF', fontWeight: '700' },
  errorBanner: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 14 },
  lengthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  lengthValue: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  sliderRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  trackTouch: { flex: 1, height: 36, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, justifyContent: 'center' },
  trackFill: { height: '100%', borderRadius: 3 },
  thumb: { position: 'absolute', width: 20, height: 20, borderRadius: 10, marginLeft: -10, borderWidth: 3, borderColor: '#FFFFFF' },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetPill: { flex: 1, minHeight: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  presetText: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  groupCard: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 16 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, minHeight: 54 },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toggleTitle: { fontWeight: '600' },
  hintPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  hintText: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  useBtn: { minHeight: 50, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  useBtnText: { color: '#FFFFFF', fontWeight: '800' },
  pressed: { opacity: 0.78 },
});
