import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { AppIcon } from './AppIcon';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatDisplayDate(iso: string): string {
  const parsed = new Date(`${iso}T12:00:00`);
  if (!Number.isFinite(parsed.getTime())) return iso || 'Pick date';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDisplayTime(hour24: number, minute: number): string {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function SimpleDatePickerModal({
  visible,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  value: string;
  onSelect: (isoDate: string) => void;
  onClose: () => void;
}) {
  const { palette, isDark } = usePreferences();
  const initial = new Date(`${value}T12:00:00`);
  const baseDate = Number.isFinite(initial.getTime()) ? initial : new Date();
  const [viewYear, setViewYear] = useState(baseDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(baseDate.getMonth());

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    'en-US',
    { month: 'long', year: 'numeric' }
  );
  const softBg = isDark ? '#1A1328' : '#F4F0FA';

  function stepMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
          onPress={() => undefined}
        >
          <View style={styles.monthHeader}>
            <Pressable onPress={() => stepMonth(-1)} style={[styles.navBtn, { backgroundColor: softBg }]}>
              <AppIcon name="chevron-left" size={16} color={palette.text} />
            </Pressable>
            <Text style={[styles.monthTitle, { color: palette.text }]}>{monthLabel}</Text>
            <Pressable onPress={() => stepMonth(1)} style={[styles.navBtn, { backgroundColor: softBg }]}>
              <AppIcon name="chevron-right" size={16} color={palette.text} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((day, idx) => (
              <Text key={`${day}_${idx}`} style={[styles.weekLabel, { color: palette.muted }]}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {Array.from({ length: firstDay }).map((_, idx) => (
              <View key={`empty_${idx}`} style={styles.cell} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const selected = iso === value;
              return (
                <Pressable
                  key={iso}
                  onPress={() => {
                    onSelect(iso);
                    onClose();
                  }}
                  style={[
                    styles.cell,
                    selected && { backgroundColor: palette.primary, borderRadius: 16 },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: selected ? '#FFFFFF' : palette.text },
                      selected && { fontWeight: '800' },
                    ]}
                  >
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={() => {
                onSelect(toDateKey(new Date()));
                onClose();
              }}
              style={[styles.pillBtn, { backgroundColor: softBg }]}
            >
              <Text style={[styles.pillText, { color: palette.primary }]}>Today</Text>
            </Pressable>
            <Pressable onPress={onClose} style={[styles.pillBtn, { backgroundColor: palette.primary }]}>
              <Text style={[styles.pillText, { color: '#FFFFFF' }]}>Done</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function SimpleClockPickerModal({
  visible,
  hour24,
  minute,
  onSelect,
  onClose,
}: {
  visible: boolean;
  hour24: number;
  minute: number;
  onSelect: (nextHour24: number, nextMinute: number) => void;
  onClose: () => void;
}) {
  const { palette, isDark } = usePreferences();
  const isPm = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const softBg = isDark ? '#1A1328' : '#F4F0FA';

  function setHour12(h: number) {
    const next24 = isPm ? (h === 12 ? 12 : h + 12) : h === 12 ? 0 : h;
    onSelect(next24, minute);
  }

  function setPeriod(pm: boolean) {
    if (pm === isPm) return;
    onSelect(pm ? (hour24 + 12) % 24 : (hour24 + 12) % 24, minute);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
          onPress={() => undefined}
        >
          <View style={styles.clockHeader}>
            <Text style={[styles.clockPreview, { color: palette.text }]}>
              {formatDisplayTime(hour24, minute)}
            </Text>
            <View style={[styles.periodWrap, { backgroundColor: softBg }]}>
              {['AM', 'PM'].map((label) => {
                const active = label === 'PM' ? isPm : !isPm;
                return (
                  <Pressable
                    key={label}
                    onPress={() => setPeriod(label === 'PM')}
                    style={[
                      styles.periodBtn,
                      active && { backgroundColor: palette.primary },
                    ]}
                  >
                    <Text style={[styles.periodText, { color: active ? '#FFFFFF' : palette.muted }]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Text style={[styles.sectionLabel, { color: palette.muted }]}>HOUR</Text>
          <View style={styles.chipGrid}>
            {HOURS.map((h) => {
              const active = h === hour12;
              return (
                <Pressable
                  key={h}
                  onPress={() => setHour12(h)}
                  style={[styles.numChip, { backgroundColor: active ? palette.primary : softBg }]}
                >
                  <Text style={[styles.numText, { color: active ? '#FFFFFF' : palette.text }]}>
                    {h}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, { color: palette.muted }]}>MINUTE</Text>
          <View style={styles.chipGrid}>
            {MINUTES.map((m) => {
              const num = Number(m);
              const active = Math.floor(minute / 5) * 5 === num;
              return (
                <Pressable
                  key={m}
                  onPress={() => onSelect(hour24, num)}
                  style={[styles.numChip, { backgroundColor: active ? palette.primary : softBg }]}
                >
                  <Text style={[styles.numText, { color: active ? '#FFFFFF' : palette.text }]}>
                    :{m}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={() => {
                const now = new Date();
                onSelect(now.getHours(), now.getMinutes());
                onClose();
              }}
              style={[styles.pillBtn, { backgroundColor: softBg }]}
            >
              <Text style={[styles.pillText, { color: palette.primary }]}>Now</Text>
            </Pressable>
            <Pressable onPress={onClose} style={[styles.pillBtn, { backgroundColor: palette.primary }]}>
              <Text style={[styles.pillText, { color: '#FFFFFF' }]}>Done</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(13,9,22,0.58)', justifyContent: 'center', paddingHorizontal: 20 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 12 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthTitle: { fontSize: 16, fontWeight: '800' },
  navBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row' },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.285%', height: 36, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  footer: { flexDirection: 'row', gap: 10, paddingTop: 4 },
  pillBtn: { flex: 1, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 14, fontWeight: '700' },
  clockHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clockPreview: { fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  periodWrap: { flexDirection: 'row', borderRadius: 10, padding: 3, gap: 2 },
  periodBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  periodText: { fontSize: 12, fontWeight: '700' },
  sectionLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.7 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  numChip: { width: '15%', minWidth: 42, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  numText: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
