import { useState } from 'react';
import { router } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { CalculatorAffordTab } from '../components/CalculatorAffordTab';
import { CalculatorSplitTab } from '../components/CalculatorSplitTab';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { DEFAULT_CURRENCY_CODE } from '../logic/finance/moneyMath';
import { useSpendingCalculator } from '../logic/finance/useSpendingCalculator';
import { scaleFontSize } from '../styles/theme';

type CalcTab = 'afford' | 'split';

export function SpendingCalculatorScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedSpendingCalculatorScreen /> : null;
}

function UnlockedSpendingCalculatorScreen() {
  const calc = useSpendingCalculator();
  const { palette, isDark, preferences } = usePreferences();
  const [tab, setTab] = useState<CalcTab>('afford');
  const size = (v: number) => scaleFontSize(v, preferences.largeText);
  const btnBg = isDark ? '#1D162B' : '#FFFFFF';
  const trackBg = isDark ? '#1A1328' : '#EDE6F7';
  const currency = calc.selectedWallet?.currencyCode ?? DEFAULT_CURRENCY_CODE;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/finance');
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Finance"
          onPress={goBack}
          style={({ pressed }) => [
            styles.circleBtn,
            { backgroundColor: btnBg, borderColor: palette.border },
            pressed && styles.pressed,
          ]}
        >
          <AppIcon name="arrow-left" size={20} color={palette.text} />
        </Pressable>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: palette.text, fontSize: size(22) }]}
          numberOfLines={1}
        >
          Calculator
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.segmentBar, { backgroundColor: trackBg }]}>
          {[
            { id: 'afford' as const, label: 'Can I afford?' },
            { id: 'split' as const, label: 'Budget split' },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setTab(item.id)}
                style={[
                  styles.segmentTab,
                  active && { backgroundColor: '#2B0D4F' },
                ]}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    { color: active ? '#FFFFFF' : palette.muted, fontSize: size(13) },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tab === 'afford' ? (
          <CalculatorAffordTab calc={calc} onBack={goBack} />
        ) : (
          <CalculatorSplitTab currency={currency} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, fontWeight: '800', letterSpacing: -0.4 },
  content: { paddingHorizontal: 16, paddingBottom: 40, gap: 14 },
  segmentBar: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  segmentTab: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmentLabel: { fontWeight: '700' },
  pressed: { opacity: 0.75 },
});
