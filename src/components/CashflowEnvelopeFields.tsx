import { StyleSheet, Text, TextInput, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { EXTRA_MONEY_ENVELOPE_NAME } from '../logic/finance/cashflowRepository';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import type { useCashflow } from '../logic/finance/useCashflow';
import type { getCashflowStyles } from '../styles/cashflow.styles';
import { scaleFontSize } from '../styles/theme';
import { CashflowExpenseEnvelopePicker } from './CashflowExpenseEnvelopePicker';
import { EnvelopeIcon } from './financeIcons';

function currencySymbol(code: string): string {
  if (code === 'PHP') return '₱';
  if (code === 'USD') return '$';
  if (code === 'EUR') return '€';
  return code;
}

export type CashflowEnvelopeFieldsProps = {
  isIncome: boolean;
  vm: ReturnType<typeof useCashflow>;
  styles: ReturnType<typeof getCashflowStyles>;
  mutedColor: string;
};

export function CashflowEnvelopeFields({
  isIncome,
  vm,
  mutedColor,
}: CashflowEnvelopeFieldsProps) {
  const { palette, isDark, preferences } = usePreferences();

  if (!isIncome) {
    return <CashflowExpenseEnvelopePicker vm={vm} />;
  }

  const groupBg = isDark ? '#1A1328' : '#F4F0FA';
  const incomeBg = isDark ? '#122B1E' : '#E6F7ED';
  const incomeFg = isDark ? '#4ADE80' : '#15803D';
  const dangerBg = isDark ? '#351420' : '#FEECEC';
  const dangerFg = isDark ? '#FB7185' : '#BE123C';
  const trackBg = isDark ? '#2A203E' : '#E2D8F2';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const symbol = currencySymbol(vm.formCurrency);

  const activeSplitsCount = vm.incomeEnvelopes.filter((env) => {
    const raw = (vm.envelopeSplits[env.id] ?? '').trim();
    return raw.length > 0 && Number(raw) > 0;
  }).length;
  const isOver = vm.extraMoneyPreviewMinor < 0;
  const totalInputNum = Number(vm.formAmount.replace(/[^0-9.]/g, '')) || 0;
  const totalMinor = Math.round(totalInputNum * 100);
  const allocatedMinor = Math.max(0, totalMinor - vm.extraMoneyPreviewMinor);
  const allocRatio =
    totalMinor > 0 ? Math.min(1, Math.max(0, allocatedMinor / totalMinor)) : 0;

  return (
    <View style={local.container}>
      <View style={local.header}>
        <Text style={[local.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          SPLIT INTO ENVELOPES
        </Text>
        <Text style={[local.headerMeta, { color: isOver ? dangerFg : palette.muted, fontSize: size(11) }]}>
          {isOver ? 'Over allocated' : activeSplitsCount > 0 ? `${activeSplitsCount} active` : 'Optional'}
        </Text>
      </View>

      <View style={[local.card, { backgroundColor: groupBg }]}>
        {vm.incomeEnvelopes.length === 0 ? (
          <View style={local.emptyWrap}>
            <Text style={[local.emptyText, { color: palette.muted, fontSize: size(13) }]}>
              No custom envelopes yet. All unallocated income goes to {EXTRA_MONEY_ENVELOPE_NAME}.
            </Text>
          </View>
        ) : (
          vm.incomeEnvelopes.map((env, idx) => {
            const rawVal = vm.envelopeSplits[env.id] ?? '';
            const hasVal = rawVal.trim().length > 0 && Number(rawVal) > 0;
            return (
              <View key={env.id}>
                {idx > 0 ? (
                  <View style={[local.divider, { borderTopColor: palette.border }]} />
                ) : null}
                <View style={local.row}>
                  <View style={[local.dotBadge, { backgroundColor: `${env.colorToken}22` }]}>
                    <EnvelopeIcon
                      name={env.name}
                      isExtraMoney={env.name === EXTRA_MONEY_ENVELOPE_NAME}
                      size={15}
                      color={env.colorToken}
                    />
                  </View>

                  <Text
                    style={[local.envName, { color: palette.text, fontSize: size(14) }, hasVal && local.envNameActive]}
                    numberOfLines={1}
                  >
                    {env.name}
                  </Text>

                  <View
                    style={[
                      local.amountPill,
                      { backgroundColor: palette.surface, borderColor: hasVal ? env.colorToken : 'transparent' },
                    ]}
                  >
                    <Text style={[local.prefix, { color: palette.muted, fontSize: size(13) }]}>
                      {symbol}
                    </Text>
                    <TextInput
                      editable={!env.readOnly}
                      value={rawVal}
                      onChangeText={(val) => vm.setEnvelopeSplit(env.id, val)}
                      placeholder="0.00"
                      placeholderTextColor={mutedColor}
                      keyboardType="decimal-pad"
                      style={[local.input, { color: palette.text, fontSize: size(14) }]}
                    />
                  </View>
                </View>
              </View>
            );
          })
        )}

        <View style={[local.summaryWrap, { backgroundColor: isOver ? dangerBg : incomeBg }]}>
          {totalMinor > 0 ? (
            <View style={[local.track, { backgroundColor: trackBg }]}>
              <View
                style={[
                  local.fill,
                  { width: `${Math.round(allocRatio * 100)}%`, backgroundColor: isOver ? dangerFg : incomeFg },
                ]}
              />
            </View>
          ) : null}

          <View style={local.summaryRow}>
            <Text style={[local.summaryLabel, { color: isOver ? dangerFg : incomeFg, fontSize: size(12) }]}>
              {isOver ? 'Over by' : `Remaining → ${EXTRA_MONEY_ENVELOPE_NAME}`}
            </Text>
            <Text style={[local.summaryValue, { color: isOver ? dangerFg : incomeFg, fontSize: size(14) }]}>
              {formatMinorToMoney(Math.abs(vm.extraMoneyPreviewMinor), vm.formCurrency)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  container: { gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  headerMeta: { fontWeight: '600' },
  card: { borderRadius: 16, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 52 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 10 },
  dotBadge: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  envName: { flex: 1, fontWeight: '500' },
  envNameActive: { fontWeight: '700' },
  amountPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, height: 38, borderRadius: 10, borderWidth: 1.2,
  },
  prefix: { fontWeight: '600' },
  input: { width: 78, textAlign: 'right', fontWeight: '700', fontVariant: ['tabular-nums'], paddingVertical: 0 },
  summaryWrap: { paddingHorizontal: 14, paddingVertical: 11, gap: 8 },
  track: { height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  summaryLabel: { fontWeight: '700', flex: 1 },
  summaryValue: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  emptyWrap: { paddingHorizontal: 14, paddingVertical: 14 },
  emptyText: { lineHeight: 19 },
});
