import { useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Calculator } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import {
  DEFAULT_CURRENCY_CODE,
  formatMinorToMoney,
} from '../logic/finance/moneyMath';
import type { useSpendingCalculator } from '../logic/finance/useSpendingCalculator';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';
import { CashflowPickerMenu, currencySymbol } from './CashflowPickerMenu';

const DAY_PRESETS = ['7', '14', '30'] as const;

export function CalculatorAffordTab({ calc, onBack }: {
  calc: ReturnType<typeof useSpendingCalculator>;
  onBack: () => void;
}) {
  const { palette, isDark, preferences } = usePreferences();
  const [walletMenuOpen, setWalletMenuOpen] = useState(false);
  const [envMenuOpen, setEnvMenuOpen] = useState(false);

  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const currency = calc.selectedWallet?.currencyCode ?? DEFAULT_CURRENCY_CODE;
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const selectedEnvelope = calc.envelopes.find((e) => e.id === calc.envelopeId);

  const walletOptions = calc.wallets.map((w) => ({
    id: w.id, label: w.name, subtitle: w.currencyCode, badgeText: (w.name || 'W').charAt(0).toUpperCase(),
  }));
  const envOptions = [
    { id: '', label: 'None', subtitle: 'Check wallet balance only', badgeText: '–' },
    ...calc.envelopes.map((e) => ({ id: e.id, label: e.name, badgeText: (e.name || 'E').charAt(0).toUpperCase() })),
  ];

  const verdict = calc.preview
    ? calc.preview.walletAfterMinor < 0
      ? { bg: 'rgba(244, 63, 94, 0.24)', color: '#FDA4AF', label: `Short by ${formatMinorToMoney(Math.abs(calc.preview.walletAfterMinor), calc.preview.currencyCode)}` }
      : calc.preview.willOverspendEnvelope
        ? { bg: 'rgba(245, 158, 11, 0.24)', color: '#FDE68A', label: `Over envelope by ${formatMinorToMoney(calc.preview.envelopeShortfallMinor, calc.preview.currencyCode)}` }
        : { bg: 'rgba(34, 197, 94, 0.24)', color: '#86EFAC', label: 'You can afford this' }
    : null;

  const envImpactOver = Boolean(calc.preview?.willOverspendEnvelope);

  if (!calc.loading && calc.wallets.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={[styles.emptyIcon, { backgroundColor: isDark ? '#2A1D42' : '#F2EAFF' }]}>
          <Calculator size={24} color={palette.primary} strokeWidth={2} />
        </View>
        <Text style={[styles.emptyTitle, { color: palette.text, fontSize: size(16) }]}>
          No wallet to check yet
        </Text>
        <Text style={[styles.emptyBody, { color: palette.muted, fontSize: size(13) }]}>
          Add a wallet in Budget first to see if you can afford a purchase.
        </Text>
        <Pressable
          onPress={onBack}
          style={[styles.primaryBtn, { backgroundColor: palette.primary, paddingHorizontal: 22 }]}
        >
          <Text style={[styles.primaryBtnText, { fontSize: size(14) }]}>Back to Finance</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {calc.loading ? (
        <ActivityIndicator accessibilityLabel="Loading calculator" color={palette.primary} />
      ) : null}

      {/* Result Hero */}
      {calc.preview && verdict ? (
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <Text style={[styles.heroLabel, { fontSize: size(11) }]}>
              SAFE DAILY · {calc.preview.remainingDays}D
            </Text>
            <View style={[styles.verdictPill, { backgroundColor: verdict.bg }]}>
              <Text style={[styles.verdictText, { color: verdict.color, fontSize: size(11) }]}>
                {verdict.label}
              </Text>
            </View>
          </View>

          <Text style={[styles.heroAmount, { fontSize: size(36) }]}>
            {formatMinorToMoney(calc.preview.dailyAllowanceMinor, calc.preview.currencyCode)}
            <Text style={styles.perDay}>/day</Text>
          </Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.statLabel}>NOW</Text>
              <Text style={[styles.statVal, { fontSize: size(14) }]} numberOfLines={1}>
                {formatMinorToMoney(calc.preview.walletBeforeMinor, calc.preview.currencyCode)}
              </Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <Text style={styles.statLabel}>AFTER</Text>
              <Text
                style={[styles.statVal, { fontSize: size(14) }, calc.preview.walletAfterMinor < 0 && { color: '#FB7185' }]}
                numberOfLines={1}
              >
                {formatMinorToMoney(calc.preview.walletAfterMinor, calc.preview.currencyCode)}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Step 1: Planned Amount */}
      <View style={[styles.amountCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          HOW MUCH IS IT?
        </Text>
        <View style={styles.amountRow}>
          <Text style={[styles.currencySign, { color: palette.primary, fontSize: size(26) }]}>
            {currencySymbol(currency)}
          </Text>
          <TextInput
            value={calc.amount}
            onChangeText={calc.setAmount}
            placeholder="0.00"
            placeholderTextColor={isDark ? '#4B3E66' : '#C9BFE0'}
            keyboardType="decimal-pad"
            style={[styles.amountInput, { color: palette.text, fontSize: size(32) }]}
          />
        </View>
      </View>

      {/* Step 2: Grouped Settings (no chip soup) */}
      <View style={[styles.groupCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setWalletMenuOpen(true)}
          style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}
        >
          <Text style={[styles.settingLabel, { color: palette.muted, fontSize: size(13) }]}>
            Pay from
          </Text>
          <View style={styles.settingValueWrap}>
            <Text style={[styles.settingValue, { color: palette.text, fontSize: size(14) }]} numberOfLines={1}>
              {calc.selectedWallet?.name ?? 'Select wallet'}
            </Text>
            <AppIcon name="chevron-right" size={16} color={palette.muted} />
          </View>
        </Pressable>

        {calc.envelopes.length > 0 ? (
          <>
            <View style={[styles.divider, { borderTopColor: palette.border }]} />
            <Pressable
              accessibilityRole="button"
              onPress={() => setEnvMenuOpen(true)}
              style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}
            >
              <Text style={[styles.settingLabel, { color: palette.muted, fontSize: size(13) }]}>
                Envelope
              </Text>
              <View style={styles.settingValueWrap}>
                <Text style={[styles.settingValue, { color: selectedEnvelope ? palette.text : palette.muted, fontSize: size(14) }]} numberOfLines={1}>
                  {selectedEnvelope?.name ?? 'Optional'}
                </Text>
                <AppIcon name="chevron-right" size={16} color={palette.muted} />
              </View>
            </Pressable>
          </>
        ) : null}

        <View style={[styles.divider, { borderTopColor: palette.border }]} />
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, { color: palette.muted, fontSize: size(13) }]}>
            Days left
          </Text>
          <View style={styles.daysControls}>
            {DAY_PRESETS.map((d) => {
              const active = calc.daysText === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => calc.setDaysText(d)}
                  style={[styles.dayPill, { backgroundColor: active ? '#2B0D4F' : softBg }]}
                >
                  <Text style={[styles.dayPillText, { color: active ? '#FFFFFF' : palette.text, fontSize: size(12) }]}>
                    {d}d
                  </Text>
                </Pressable>
              );
            })}
            <TextInput
              value={calc.daysText}
              onChangeText={calc.setDaysText}
              keyboardType="number-pad"
              maxLength={3}
              style={[styles.dayInput, { backgroundColor: softBg, color: palette.text, fontSize: size(12) }]}
            />
          </View>
        </View>

        {calc.preview && calc.preview.envelopeBeforeMinor !== null && calc.preview.envelopeAfterMinor !== null ? (
          <>
            <View style={[styles.divider, { borderTopColor: palette.border }]} />
            <View style={[styles.impactRow, { backgroundColor: envImpactOver ? (isDark ? '#3B2D12' : '#FEF3C7') : softBg }]}>
              <Text style={[styles.impactLabel, { color: envImpactOver ? (isDark ? '#FBBF24' : '#B45309') : palette.muted, fontSize: size(12) }]}>
                {envImpactOver ? 'Over envelope' : 'Envelope after'}
              </Text>
              <Text style={[styles.impactValue, { color: envImpactOver ? (isDark ? '#FBBF24' : '#B45309') : palette.text, fontSize: size(13) }]}>
                {formatMinorToMoney(calc.preview.envelopeAfterMinor, calc.preview.currencyCode)}
              </Text>
            </View>
          </>
        ) : null}
      </View>

      {calc.error || calc.previewError ? (
        <View style={[styles.banner, { backgroundColor: isDark ? '#351420' : '#FEECEC' }]}>
          <Text style={{ color: isDark ? '#FB7185' : '#BE123C', fontWeight: '600', fontSize: size(13) }}>
            {calc.error || calc.previewError}
          </Text>
        </View>
      ) : null}

      {calc.selectedWallet ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/finance/expenses')}
          style={({ pressed }) => [styles.primaryBtn, { backgroundColor: palette.primary }, pressed && styles.pressed]}
        >
          <Text style={[styles.primaryBtnText, { fontSize: size(15) }]}>Log as expense</Text>
        </Pressable>
      ) : null}

      <CashflowPickerMenu visible={walletMenuOpen} title="Pay From Wallet" options={walletOptions} selectedId={calc.walletId} accentColor={palette.primary} onSelect={calc.setWalletId} onClose={() => setWalletMenuOpen(false)} />
      <CashflowPickerMenu visible={envMenuOpen} title="Select Envelope" options={envOptions} selectedId={calc.envelopeId} accentColor={palette.primary} onSelect={calc.setEnvelopeId} onClose={() => setEnvMenuOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  banner: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  empty: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 26, alignItems: 'center', gap: 10 },
  emptyIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontWeight: '800' },
  emptyBody: { textAlign: 'center', lineHeight: 19 },
  hero: { backgroundColor: '#2B0D4F', borderRadius: 22, padding: 18, gap: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heroLabel: { color: 'rgba(255,255,255,0.68)', fontWeight: '700', letterSpacing: 0.7 },
  verdictPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  verdictText: { fontWeight: '800' },
  heroAmount: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.9, fontVariant: ['tabular-nums'] },
  perDay: { fontSize: 16, fontWeight: '600', color: 'rgba(255,255,255,0.72)' },
  heroStats: { flexDirection: 'row', alignItems: 'center', paddingTop: 4 },
  heroStat: { flex: 1, gap: 2 },
  heroStatDivider: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.16)', marginHorizontal: 12 },
  statLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  statVal: { color: '#FFFFFF', fontWeight: '700', fontVariant: ['tabular-nums'] },
  amountCard: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingVertical: 14, gap: 4 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  currencySign: { fontWeight: '800' },
  amountInput: { flex: 1, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'], paddingVertical: 2 },
  groupCard: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 16 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, minHeight: 54, gap: 10 },
  settingLabel: { fontWeight: '600' },
  settingValueWrap: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  settingValue: { fontWeight: '700' },
  daysControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dayPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  dayPillText: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  dayInput: { width: 42, textAlign: 'center', paddingVertical: 5, borderRadius: 8, fontWeight: '700', fontVariant: ['tabular-nums'] },
  impactRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 11 },
  impactLabel: { fontWeight: '700' },
  impactValue: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  primaryBtn: { minHeight: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800' },
  pressed: { opacity: 0.72 },
});
