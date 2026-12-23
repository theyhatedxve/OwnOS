import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Check, Globe, Moon, Sun } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { FontSizePreset } from '../logic/settings/settingsRepository';
import { ACCENT_PRESETS, scaleFontSize } from '../styles/theme';

const FONT_SIZES: { id: FontSizePreset; label: string; sample: number }[] = [
  { id: 'small', label: 'Small', sample: 13 },
  { id: 'medium', label: 'Medium', sample: 15 },
  { id: 'large', label: 'Large', sample: 18 },
];

export type SettingsAppearanceSectionProps = {
  onSetThemeMode: (mode: 'light' | 'dark') => void;
};

export function SettingsAppearanceSection({
  onSetThemeMode,
}: SettingsAppearanceSectionProps) {
  const { palette, isDark, preferences, updatePreferences } = usePreferences();
  const softBg = palette.surfaceSoft;
  const trackBg = isDark ? '#262D3B' : '#E2DFD7';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const previewScale =
    preferences.fontSize === 'small' ? 0.92 : preferences.fontSize === 'large' ? 1.12 : 1;

  return (
    <View style={styles.wrap}>
      {/* Live Mini Preview */}
      <View
        style={[
          styles.previewCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.previewTop}>
          <View style={[styles.previewDot, { backgroundColor: palette.primary }]} />
          <Text style={[styles.previewEyebrow, { color: palette.muted, fontSize: size(10) }]}>
            LIVE PREVIEW
          </Text>
          <View style={[styles.previewBadge, { backgroundColor: palette.primaryLight }]}>
            <Text style={[styles.previewBadgeText, { color: palette.primary, fontSize: size(10) }]}>
              {isDark ? 'Dark' : 'Light'}
            </Text>
          </View>
        </View>

        <View style={styles.previewContent}>
          <View style={styles.previewCopy}>
            <Text
              style={[
                styles.previewTitle,
                { color: palette.text, fontSize: Math.round(16 * previewScale) },
              ]}
              numberOfLines={1}
            >
              OwnOS looks great
            </Text>
            <Text
              style={[
                styles.previewSub,
                { color: palette.muted, fontSize: Math.round(12 * previewScale) },
              ]}
              numberOfLines={1}
            >
              {preferences.accentColor} accent · {preferences.fontSize} text
            </Text>
          </View>
          <View style={[styles.previewBtn, { backgroundColor: palette.primary }]}>
            <Text style={[styles.previewBtnText, { color: palette.primaryText }]}>Button</Text>
          </View>
        </View>
      </View>

      {/* Theme */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          THEME
        </Text>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={[styles.segTrack, { backgroundColor: softBg }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: !isDark }}
              onPress={() => onSetThemeMode('light')}
              style={[styles.segBtn, !isDark && { backgroundColor: palette.heroBg }]}
            >
              <Sun size={15} color={!isDark ? '#FFFFFF' : palette.muted} strokeWidth={2.2} />
              <Text style={[styles.segText, { color: !isDark ? '#FFFFFF' : palette.text, fontSize: size(13) }]}>
                Light
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isDark }}
              onPress={() => onSetThemeMode('dark')}
              style={[styles.segBtn, isDark && { backgroundColor: palette.primary }]}
            >
              <Moon size={15} color={isDark ? '#FFFFFF' : palette.muted} strokeWidth={2.2} />
              <Text style={[styles.segText, { color: isDark ? '#FFFFFF' : palette.text, fontSize: size(13) }]}>
                Dark
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Accent Color */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          ACCENT COLOR
        </Text>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.swatchRow}>
            {ACCENT_PRESETS.map((preset) => {
              const active = preferences.accentColor === preset.id;
              const color = isDark ? preset.darkPrimary : preset.lightPrimary;
              return (
                <Pressable
                  key={preset.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${preset.label} accent color`}
                  onPress={() => void updatePreferences({ accentColor: preset.id })}
                  style={styles.swatchItem}
                >
                  <View
                    style={[
                      styles.swatchCircle,
                      { backgroundColor: color },
                      active && { borderWidth: 3, borderColor: palette.text },
                    ]}
                  >
                    {active ? <Check size={16} color="#FFFFFF" strokeWidth={2.8} /> : null}
                  </View>
                  <Text
                    style={[
                      styles.swatchLabel,
                      { color: active ? palette.text : palette.muted, fontSize: size(11) },
                      active && styles.swatchLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Font Size */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          TEXT SIZE
        </Text>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={[styles.segTrack, { backgroundColor: softBg }]}>
            {FONT_SIZES.map((fs) => {
              const active = preferences.fontSize === fs.id;
              return (
                <Pressable
                  key={fs.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() =>
                    void updatePreferences({
                      fontSize: fs.id,
                      largeText: fs.id === 'large',
                    })
                  }
                  style={[styles.sizeBtn, active && { backgroundColor: isDark ? palette.primary : palette.heroBg }]}
                >
                  <Text
                    style={[
                      styles.sampleA,
                      { color: active ? '#FFFFFF' : palette.text, fontSize: fs.sample },
                    ]}
                  >
                    Aa
                  </Text>
                  <Text
                    style={[
                      styles.segText,
                      { color: active ? 'rgba(255,255,255,0.88)' : palette.muted, fontSize: size(11) },
                    ]}
                  >
                    {fs.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Privacy Toggle */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          PRIVACY
        </Text>
        <View style={[styles.groupCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.switchRow}>
            <View style={[styles.iconBox, { backgroundColor: softBg }]}>
              <Globe size={17} color={palette.primary} strokeWidth={2.1} />
            </View>
            <View style={styles.switchMeta}>
              <Text style={[styles.switchTitle, { color: palette.text, fontSize: size(14) }]}>
                Website icons
              </Text>
              <Text style={[styles.switchSub, { color: palette.muted, fontSize: size(12) }]}>
                Turn off for full offline privacy
              </Text>
            </View>
            <Switch
              value={preferences.websiteIcons}
              onValueChange={(v) => void updatePreferences({ websiteIcons: v })}
              trackColor={{ false: trackBg, true: palette.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  previewCard: {
    borderRadius: 20, borderWidth: StyleSheet.hairlineWidth,
    padding: 16, gap: 12,
  },
  previewTop: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  previewDot: { width: 8, height: 8, borderRadius: 4 },
  previewEyebrow: { flex: 1, fontWeight: '700', letterSpacing: 0.8 },
  previewBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  previewBadgeText: { fontWeight: '800' },
  previewContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  previewCopy: { flex: 1, gap: 2 },
  previewTitle: { fontWeight: '800', letterSpacing: -0.3 },
  previewSub: { fontWeight: '500' },
  previewBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  previewBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  section: { gap: 8 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 2 },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 12 },
  segTrack: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  segBtn: { flex: 1, minHeight: 42, borderRadius: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  sizeBtn: { flex: 1, minHeight: 54, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 1 },
  sampleA: { fontWeight: '800' },
  segText: { fontWeight: '700' },
  swatchRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 4 },
  swatchItem: { alignItems: 'center', gap: 6, flex: 1 },
  swatchCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  swatchLabel: { fontWeight: '600' },
  swatchLabelActive: { fontWeight: '800' },
  groupCard: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  iconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  switchMeta: { flex: 1, gap: 1 },
  switchTitle: { fontWeight: '700' },
  switchSub: { fontWeight: '500' },
});
