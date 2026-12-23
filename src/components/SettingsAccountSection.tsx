import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Camera, Check, ShieldCheck, Trash2 } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { computeInitials } from '../logic/settings/profileDefaults';
import { scaleFontSize } from '../styles/theme';

const AVATAR_COLORS = [
  '#7525D8',
  '#2563EB',
  '#0891B2',
  '#16A34A',
  '#D97706',
  '#DB2777',
  '#3F3F46',
] as const;

export type SettingsAccountSectionProps = {
  nameDraft: string;
  onChangeNameDraft: (v: string) => void;
  onPickPhoto: () => void;
  onRemovePhoto: () => void;
  onSaveName: () => void;
};

export function SettingsAccountSection({
  nameDraft,
  onChangeNameDraft,
  onPickPhoto,
  onRemovePhoto,
  onSaveName,
}: SettingsAccountSectionProps) {
  const { palette, isDark, preferences, updatePreferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const liveName = nameDraft.trim() || preferences.displayName;
  const liveInitials = computeInitials(liveName);

  return (
    <View style={styles.wrap}>
      {/* Live Profile Hero */}
      <View style={styles.hero}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change profile picture"
          onPress={onPickPhoto}
          style={({ pressed }) => [styles.avatarWrap, pressed && styles.pressed]}
        >
          <View style={[styles.avatar, { backgroundColor: preferences.avatarColor }]}>
            {preferences.avatarUri ? (
              <Image source={{ uri: preferences.avatarUri }} style={styles.avatarImg} resizeMode="cover" />
            ) : (
              <Text style={[styles.initials, { fontSize: size(28) }]}>{liveInitials}</Text>
            )}
          </View>
          <View style={[styles.cameraBadge, { backgroundColor: '#FFFFFF' }]}>
            <Camera size={14} color="#2B0D4F" strokeWidth={2.3} />
          </View>
        </Pressable>

        <Text style={[styles.heroName, { fontSize: size(20) }]} numberOfLines={1}>
          {liveName}
        </Text>

        <View style={styles.localRow}>
          <ShieldCheck size={12} color="rgba(255,255,255,0.72)" strokeWidth={2.2} />
          <Text style={[styles.localText, { fontSize: size(12) }]}>
            Stored only on this device
          </Text>
        </View>

        {preferences.avatarUri ? (
          <Pressable
            accessibilityRole="button"
            onPress={onRemovePhoto}
            style={({ pressed }) => [styles.removeBtn, pressed && styles.pressed]}
          >
            <Trash2 size={12} color="#FDA4AF" strokeWidth={2.2} />
            <Text style={[styles.removeText, { fontSize: size(12) }]}>Remove photo</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Avatar Color Swatches */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          AVATAR COLOR
        </Text>
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.swatchRow}>
            {AVATAR_COLORS.map((hex) => {
              const selected = !preferences.avatarUri && preferences.avatarColor === hex;
              return (
                <Pressable
                  key={hex}
                  accessibilityRole="button"
                  accessibilityLabel={`Select avatar color ${hex}`}
                  accessibilityState={{ selected }}
                  onPress={() => void updatePreferences({ avatarColor: hex, avatarUri: null })}
                  style={[
                    styles.swatch,
                    { backgroundColor: hex },
                    selected && { borderWidth: 3, borderColor: palette.text },
                  ]}
                >
                  {selected ? <Check size={15} color="#FFFFFF" strokeWidth={2.8} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Display Name */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          DISPLAY NAME
        </Text>
        <View style={[styles.nameCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <TextInput
            value={nameDraft}
            onChangeText={onChangeNameDraft}
            placeholder="Your name"
            placeholderTextColor={palette.muted}
            style={[styles.input, { backgroundColor: softBg, color: palette.text, fontSize: size(15) }]}
            maxLength={40}
          />
          <Pressable
            accessibilityRole="button"
            onPress={onSaveName}
            style={({ pressed }) => [styles.saveBtn, { backgroundColor: palette.primary }, pressed && styles.pressed]}
          >
            <Text style={[styles.saveText, { fontSize: size(14) }]}>Save profile</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 18 },
  hero: {
    backgroundColor: '#2B0D4F',
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  avatarWrap: { marginBottom: 4 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', borderWidth: 3, borderColor: 'rgba(255,255,255,0.2)',
  },
  avatarImg: { width: '100%', height: '100%' },
  initials: { color: '#FFFFFF', fontWeight: '800' },
  cameraBadge: {
    position: 'absolute', right: -2, bottom: -2,
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  heroName: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.3 },
  localRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  localText: { color: 'rgba(255,255,255,0.72)', fontWeight: '500' },
  removeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    marginTop: 4, paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 999, backgroundColor: 'rgba(244,63,94,0.18)',
  },
  removeText: { color: '#FDA4AF', fontWeight: '700' },
  section: { gap: 8 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 2 },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 14 },
  swatchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  swatch: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  nameCard: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 12 },
  input: { borderRadius: 12, paddingHorizontal: 14, minHeight: 48, fontWeight: '600' },
  saveBtn: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#FFFFFF', fontWeight: '800' },
  pressed: { opacity: 0.76 },
});
