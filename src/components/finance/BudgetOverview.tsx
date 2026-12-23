import { useCallback, useEffect, useState } from 'react';
import { router, useIsFocused } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { AppIcon } from '../AppIcon';
import { FinanceSavingsGoalsSection } from '../FinanceSavingsGoalsSection';
import { loadLiteralEnvelopes, type EnvelopeOverviewSnapshot } from '../../logic/finance/cashflowRepository';
import { listSavingsGoals, type SavingsGoalView } from '../../logic/finance/goalsRepository';
import { DEFAULT_CURRENCY_CODE, formatMinorToMoney } from '../../logic/finance/moneyMath';
import { type Styles, type Finance } from './FinanceControls';
import { BudgetWallets } from './BudgetWallets';
import { BudgetEnvelopeSection } from './BudgetEnvelopeSection';

function formatMonthDisplay(monthKey?: string): string {
  if (!monthKey) {
    return new Date().toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return monthKey;
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function BudgetOverview({
  styles,
  finance,
  paletteMuted,
  isDark,
  refreshTick,
}: {
  styles: Styles;
  finance: Finance;
  paletteMuted: string;
  isDark: boolean;
  refreshTick: number;
}) {
  const isFocused = useIsFocused();
  const [envelopeSnapshot, setEnvelopeSnapshot] =
    useState<EnvelopeOverviewSnapshot | null>(null);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoalView[]>([]);
  const [hideBalance, setHideBalance] = useState(false);
  const primaryCurrency = finance.summary?.currencies[0];
  const currencyCode = primaryCurrency?.currencyCode ?? DEFAULT_CURRENCY_CODE;

  const refreshEnvelopes = useCallback(async () => {
    const [envRes, goalsRes] = await Promise.all([
      loadLiteralEnvelopes(currencyCode),
      listSavingsGoals(),
    ]);
    if (envRes.ok) setEnvelopeSnapshot(envRes.data);
    if (goalsRes.ok) setSavingsGoals(goalsRes.data);
  }, [currencyCode]);

  useEffect(() => {
    if (!isFocused) return;
    const t = setTimeout(() => {
      void refreshEnvelopes();
    }, 0);
    return () => clearTimeout(t);
  }, [isFocused, refreshEnvelopes, refreshTick]);

  const literalEnvelopes = envelopeSnapshot?.envelopes ?? [];
  const envelopesTotalMinor = envelopeSnapshot?.totalBalanceMinor ?? 0;
  const activeWallets = finance.wallets.filter(
    (w) => !w.isArchived && w.currencyCode === currencyCode
  );
  const walletsTotalMinor = activeWallets.reduce(
    (sum, w) => sum + w.balanceMinor,
    0
  );
  const savingsTotalMinor = savingsGoals
    .filter((g) => g.currencyCode === currencyCode)
    .reduce((sum, g) => sum + g.savedMinor, 0);
  // Wallet opening balances + income - expenses automatically reflected in Available Balance
  const availableBalanceMinor =
    activeWallets.length > 0 ? walletsTotalMinor : envelopesTotalMinor;

  const incomeColor = isDark ? '#4ADE80' : '#15803D';
  const expenseColor = isDark ? '#FB7185' : '#BE123C';

  function displayMoney(minor: number, code: string): string {
    if (hideBalance) return '₱ ******';
    return formatMinorToMoney(minor, code);
  }

  return (
    <>
      {/* Elevated Available Balance Hero Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <Text style={styles.heroEyebrow}>
            {formatMonthDisplay(finance.summary?.monthLabel)} · Available
          </Text>
          <View style={styles.heroCurrencyPill}>
            <Text style={styles.heroCurrencyText}>{currencyCode}</Text>
          </View>
        </View>

        <View style={styles.heroAmountRow}>
          <Text style={styles.heroAmount} numberOfLines={1}>
            {displayMoney(availableBalanceMinor, currencyCode)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              hideBalance ? 'Show available balance' : 'Hide available balance'
            }
            onPress={() => setHideBalance((prev) => !prev)}
            style={({ pressed }) => [styles.eyeBtn, pressed && styles.pressed]}
          >
            <AppIcon
              name={hideBalance ? 'eye-off' : 'eye'}
              size={18}
              color="#FFFFFF"
            />
          </Pressable>
        </View>

        <View style={styles.heroStatsStrip}>
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatLabel}>Envelopes</Text>
            <Text style={styles.heroStatValue} numberOfLines={1}>
              {displayMoney(envelopesTotalMinor, currencyCode)}
            </Text>
          </View>
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatLabel}>
              Wallets ({activeWallets.length})
            </Text>
            <Text style={styles.heroStatValue} numberOfLines={1}>
              {displayMoney(walletsTotalMinor, currencyCode)}
            </Text>
          </View>
          <View style={styles.heroStatCol}>
            <Text style={styles.heroStatLabel}>Savings</Text>
            <Text style={styles.heroStatValue} numberOfLines={1}>
              {displayMoney(savingsTotalMinor, currencyCode)}
            </Text>
          </View>
        </View>
      </View>

      {/* Income & Expense Quick Trackers */}
      <View style={styles.trackerRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/finance/income')}
          style={({ pressed }) => [
            styles.trackerCard,
            styles.trackerIncomeAccent,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.trackerCardTop}>
            <View style={[styles.trackerIconWrap, styles.trackerIncomeBg]}>
              <AppIcon name="trending-up" size={20} color={incomeColor} />
            </View>
            <AppIcon name="chevron-right" size={16} color={paletteMuted} />
          </View>
          <View>
            <Text style={styles.trackerTitle}>Income</Text>
            <Text style={styles.trackerSub}>Log & split earnings</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/finance/expenses')}
          style={({ pressed }) => [
            styles.trackerCard,
            styles.trackerExpenseAccent,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.trackerCardTop}>
            <View style={[styles.trackerIconWrap, styles.trackerExpenseBg]}>
              <AppIcon name="trending-down" size={20} color={expenseColor} />
            </View>
            <AppIcon name="chevron-right" size={16} color={paletteMuted} />
          </View>
          <View>
            <Text style={styles.trackerTitle}>Expenses</Text>
            <Text style={styles.trackerSub}>Auto-deduct Extra Money</Text>
          </View>
        </Pressable>
      </View>

      {/* Savings Goals Section */}
      <FinanceSavingsGoalsSection
        goals={savingsGoals}
        displayMoney={displayMoney}
      />

      {finance.summary && finance.summary.pendingBillsCount > 0 ? (
        <View style={styles.overspendBanner}>
          <Text style={styles.overspendBannerTitle}>
            {finance.summary.pendingBillsCount === 1
              ? '1 recurring bill pending'
              : `${finance.summary.pendingBillsCount} recurring bills pending`}
          </Text>
          <Text style={styles.overspendBannerBody}>
            Review and approve pending bills in Tools → Recurring.
          </Text>
        </View>
      ) : null}

      <BudgetEnvelopeSection
        styles={styles}
        paletteMuted={paletteMuted}
        currencyCode={currencyCode}
        displayMoney={displayMoney}
        literalEnvelopes={literalEnvelopes}
        refreshEnvelopes={refreshEnvelopes}
      />
      <BudgetWallets
        styles={styles}
        finance={finance}
        currencyCode={currencyCode}
        displayMoney={displayMoney}
      />
    </>
  );
}
