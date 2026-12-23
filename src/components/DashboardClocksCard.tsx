import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { WorldClockCity } from '../logic/dashboard/worldClocks';
import { scaleFontSize } from '../styles/theme';

export type WorldClockReading = {
  id: string;
  city: string;
  isLocal: boolean;
  timeText: string;
  dateText: string;
};

export type DashboardClocksCardProps = {
  worldClocks: WorldClockReading[];
  availableCities: WorldClockCity[];
  showCityPicker: boolean;
  onToggleCityPicker: () => void;
  onAddCity: (city: WorldClockCity) => void;
  onRemoveCity: (cityId: string) => void;
};

export function DashboardClocksCard({
  worldClocks,
  availableCities,
  showCityPicker,
  onToggleCityPicker,
  onAddCity,
  onRemoveCity,
}: DashboardClocksCardProps) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          WORLD CLOCKS
        </Text>
        <View style={styles.liveRow}>
          <View style={styles.liveDot} />
          <Text style={[styles.liveText, { color: palette.muted, fontSize: size(11) }]}>
            Live
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        {worldClocks.map((clock, idx) => (
          <View key={clock.id}>
            {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityHint={clock.isLocal ? undefined : 'Long press to remove city'}
              onLongPress={() => { if (!clock.isLocal) onRemoveCity(clock.id); }}
              style={styles.row}
            >
              <View style={styles.left}>
                <Text style={[styles.city, { color: palette.text, fontSize: size(14) }]}>
                  {clock.city}
                </Text>
                {clock.isLocal ? (
                  <View style={[styles.localPill, { backgroundColor: softBg }]}>
                    <Text style={[styles.localText, { color: palette.primary, fontSize: size(10) }]}>
                      Local
                    </Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.right}>
                <Text style={[styles.time, { color: palette.text, fontSize: size(15) }]}>
                  {clock.timeText}
                </Text>
                <Text style={[styles.date, { color: palette.muted, fontSize: size(11) }]}>
                  {clock.dateText}
                </Text>
              </View>
            </Pressable>
          </View>
        ))}

        {availableCities.length > 0 ? (
          <>
            <View style={[styles.divider, { borderTopColor: palette.border }]} />
            <Pressable
              accessibilityRole="button"
              onPress={onToggleCityPicker}
              style={({ pressed }) => [styles.addRow, pressed && styles.pressed]}
            >
              <Text style={[styles.addText, { color: palette.primary, fontSize: size(13) }]}>
                {showCityPicker ? 'Close city list' : '+ Add city'}
              </Text>
            </Pressable>
            {showCityPicker ? (
              <View style={styles.chips}>
                {availableCities.map((city) => (
                  <Pressable
                    key={city.id}
                    accessibilityRole="button"
                    onPress={() => onAddCity(city)}
                    style={[styles.chip, { backgroundColor: softBg }]}
                  >
                    <Text style={[styles.chipText, { color: palette.text, fontSize: size(12) }]}>
                      + {city.city}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#16A34A' },
  liveText: { fontWeight: '600' },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  city: { fontWeight: '700' },
  localPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  localText: { fontWeight: '700' },
  right: { alignItems: 'flex-end', gap: 1 },
  time: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  date: { fontWeight: '500' },
  addRow: { paddingHorizontal: 14, paddingVertical: 11, alignItems: 'center' },
  addText: { fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingHorizontal: 14, paddingBottom: 14 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  chipText: { fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
