import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PiggyBank, Receipt, ShoppingBag } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import {
  formatMinorToMoney,
  parseMoneyInputToMinor,
} from '../logic/finance/moneyMath';
import { scaleFontSize } from '../styles/theme';
import { currencySymbol } from './CashflowPickerMenu';

const SPLIT_PRESETS = [
  { id: '50-30-20', label: '50/30/20', needs: 50, wants: 30, savings: 20 },
  { id: '60-20-20', label: '60/20/20', needs: 60, wants: 20, savings: 20 },
  { id: '70-20-10', label: '70/20/10', needs: 70, wants: 20, savings: 10 },
  { id: '40-30-30', label: '40/30/30', needs: 40, wants: 30, savings: 30 },
] as const;

export function CalculatorSplitTab({ currency }: { currency: string }) {
  const { palette, isDark, preferences } = usePreferences();
  const [splitInput, setSplitInput] = useState('3000');
  const [presetId, setPresetId] =
    useState<(typeof SPLIT_PRESETS)[number]['id']>('50-30-20');

  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const activePreset =
    SPLIT_PRESETS.find((p) => p.id === presetId) ?? SPLIT_PRESETS[0];

  const parsedSplit = parseMoneyInputToMinor(splitInput, true, currency);
  const splitMinor = parsedSplit.ok ? parsedSplit.data : 0;
  const needsMinor = Math.round((splitMinor * activePreset.needs) / 100);
  const wantsMinor = Math.round((splitMinor * activePreset.wants) / 100);
  const savingsMinor = Math.max(0, splitMinor - needsMinor - wantsMinor);

  const buckets = [
    {
      key: 'needs',
      label: 'Needs',
      hint: 'Bills, food & essentials',
      pct: activePreset.needs,
      minor: needsMinor,
      color: '#7525D8',
    },
    {
      key: 'wants',
      label: 'Wants',
      hint: 'Dining, shopping & fun',
      pct: activePreset.wants,
      minor: wantsMinor,
      color: isDark ? '#60A5FA' : '#2563EB',
    },
    {
      key: 'savings',
      label: 'Savings',
      hint: 'Goals & emergency fund',
      pct: activePreset.savings,
      minor: savingsMinor,
      color: isDark ? '#4ADE80' : '#15803D',
    },
  ] as const;

  return (
    <View style={styles.wrap}>
      {/* Visual Split Hero */}
      <View style={styles.hero}>
        <Text style={[styles.heroLabel, { fontSize: size(11) }]}>
          SPLIT RULE · {activePreset.label}
        </Text>
        <Text style={[styles.heroAmount, { fontSize: size(36) }]}>
          {formatMinorToMoney(splitMinor, currency)}
        </Text>
        <View style={styles.ratioTrack}>
          <View style={[styles.ratioSeg, { flex: activePreset.needs, backgroundColor: '#C084FC' }]} />
          <View style={[styles.ratioSeg, { flex: activePreset.wants, backgroundColor: '#60A5FA' }]} />
          <View style={[styles.ratioSeg, { flex: activePreset.savings, backgroundColor: '#4ADE80' }]} />
        </View>
        <View style={styles.presetRow}>
          {SPLIT_PRESETS.map((p) => {
            const active = p.id === presetId;
            return (
              <Pressable
                key={p.id}
                onPress={() => setPresetId(p.id)}
                style={[
                  styles.presetPill,
                  { backgroundColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.12)' },
                ]}
              >
                <Text
                  style={[
                    styles.presetText,
                    { color: active ? '#2B0D4F' : 'rgba(255,255,255,0.85)', fontSize: size(11) },
                  ]}
                >
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Open Amount Input */}
      <View style={[styles.amountCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          AMOUNT TO SPLIT
        </Text>
        <View style={styles.amountRow}>
          <Text style={[styles.currencySign, { color: palette.primary, fontSize: size(26) }]}>
            {currencySymbol(currency)}
          </Text>
          <TextInput
            value={splitInput}
            onChangeText={setSplitInput}
            placeholder="0.00"
            placeholderTextColor={isDark ? '#4B3E66' : '#C9BFE0'}
            keyboardType="decimal-pad"
            style={[styles.amountInput, { color: palette.text, fontSize: size(32) }]}
          />
        </View>
      </View>

      {/* Breakdown Card */}
      <View style={[styles.groupCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {buckets.map((bucket, idx) => (
          <View key={bucket.key}>
            {idx > 0 ? (
              <View style={[styles.divider, { borderTopColor: palette.border }]} />
            ) : null}
            <View style={styles.bucketRow}>
              <View style={[styles.iconBox, { backgroundColor: softBg }]}>
                {bucket.key === 'needs' ? (
                  <Receipt size={17} color={bucket.color} strokeWidth={2.1} />
                ) : bucket.key === 'wants' ? (
                  <ShoppingBag size={17} color={bucket.color} strokeWidth={2.1} />
                ) : (
                  <PiggyBank size={17} color={bucket.color} strokeWidth={2.1} />
                )}
              </View>
              <View style={styles.bucketMeta}>
                <Text style={[styles.bucketLabel, { color: palette.text, fontSize: size(14) }]}>
                  {bucket.label}{' '}
                  <Text style={{ color: palette.muted, fontWeight: '600' }}>
                    {bucket.pct}%
                  </Text>
                </Text>
                <Text style={[styles.bucketHint, { color: palette.muted, fontSize: size(12) }]} numberOfLines={1}>
                  {bucket.hint}
                </Text>
              </View>
              <Text style={[styles.bucketAmount, { color: bucket.color, fontSize: size(15) }]}>
                {formatMinorToMoney(bucket.minor, currency)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  hero: { backgroundColor: '#2B0D4F', borderRadius: 22, padding: 18, gap: 12 },
  heroLabel: { color: 'rgba(255,255,255,0.68)', fontWeight: '700', letterSpacing: 0.7 },
  heroAmount: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.9, fontVariant: ['tabular-nums'] },
  ratioTrack: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 3 },
  ratioSeg: { borderRadius: 4 },
  presetRow: { flexDirection: 'row', gap: 6, marginTop: 2 },
  presetPill: { flex: 1, paddingVertical: 7, borderRadius: 10, alignItems: 'center' },
  presetText: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  amountCard: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 14, gap: 4 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  currencySign: { fontWeight: '800' },
  amountInput: { flex: 1, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'], paddingVertical: 2 },
  groupCard: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 62 },
  bucketRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14 },
  iconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  bucketMeta: { flex: 1, gap: 2 },
  bucketLabel: { fontWeight: '700' },
  bucketHint: { fontWeight: '500' },
  bucketAmount: { fontWeight: '800', fontVariant: ['tabular-nums'] },
});
