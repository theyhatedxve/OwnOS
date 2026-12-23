import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { EXTRA_MONEY_ENVELOPE_NAME } from '../logic/finance/cashflowRepository';
import type { useCashflow } from '../logic/finance/useCashflow';
import { scaleFontSize } from '../styles/theme';
import { EnvelopeIcon } from './financeIcons';

export function CashflowExpenseEnvelopePicker({
  vm,
}: {
  vm: ReturnType<typeof useCashflow>;
}) {
  const { palette, isDark, preferences } = usePreferences();
  const groupBg = isDark ? '#1A1328' : '#F4F0FA';
  const activeBg = isDark ? '#361A26' : '#FFE8EC';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          DEDUCT FROM ENVELOPE
        </Text>
        <Text style={[styles.headerMeta, { color: palette.muted, fontSize: size(11) }]}>
          Auto default
        </Text>
      </View>

      <View style={styles.expenseGrid}>
        <Pressable
          accessibilityRole="button"
          onPress={() => vm.setSelectedExpenseEnvelopeId(null)}
          style={[
            styles.expenseTile,
            {
              backgroundColor: vm.selectedExpenseEnvelopeId === null ? activeBg : groupBg,
              borderColor: vm.selectedExpenseEnvelopeId === null ? '#E11D48' : 'transparent',
            },
          ]}
        >
          <View style={[styles.iconWrap, { backgroundColor: `${palette.primary}1F` }]}>
            <EnvelopeIcon
              name={EXTRA_MONEY_ENVELOPE_NAME}
              isExtraMoney
              size={13}
              color={palette.primary}
            />
          </View>
          <Text
            style={[
              styles.expenseTileText,
              { color: palette.text, fontSize: size(12) },
              vm.selectedExpenseEnvelopeId === null && styles.activeText,
            ]}
          >
            {EXTRA_MONEY_ENVELOPE_NAME} (Auto)
          </Text>
        </Pressable>

        {vm.nonExtraEnvelopes.map((env) => {
          const active = vm.selectedExpenseEnvelopeId === env.id;
          return (
            <Pressable
              key={env.id}
              accessibilityRole="button"
              onPress={() => vm.setSelectedExpenseEnvelopeId(env.id)}
              style={[
                styles.expenseTile,
                {
                  backgroundColor: active ? activeBg : groupBg,
                  borderColor: active ? '#E11D48' : 'transparent',
                },
              ]}
            >
              <View style={[styles.iconWrap, { backgroundColor: `${env.colorToken}1F` }]}>
                <EnvelopeIcon
                  name={env.name}
                  isExtraMoney={env.isExtraMoney}
                  size={13}
                  color={env.colorToken}
                />
              </View>
              <Text
                style={[
                  styles.expenseTileText,
                  { color: palette.text, fontSize: size(12) },
                  active && styles.activeText,
                ]}
              >
                {env.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  headerMeta: { fontWeight: '600' },
  expenseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  expenseTile: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, borderWidth: 1.2,
  },
  iconWrap: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  expenseTileText: { fontWeight: '500' },
  activeText: { fontWeight: '700' },
});
