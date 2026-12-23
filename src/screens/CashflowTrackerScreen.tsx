import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { CashflowFormSheet } from '../components/CashflowFormSheet';
import { CashflowPreviewSheet } from '../components/CashflowPreviewSheet';
import { IncomeAreaChart } from '../components/IncomeAreaChart';
import { SkeletonListCard } from '../components/LoadingSkeleton';
import { usePreferences } from '../context/PreferencesContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type CashflowKind,
} from '../logic/finance/cashflowRepository';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { useCashflow } from '../logic/finance/useCashflow';
import { getCashflowStyles } from '../styles/cashflow.styles';

function formatIsoDate(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function CashflowTrackerScreen({ kind }: { kind: CashflowKind }) {
  const insets = useSafeAreaInsets();
  const { palette, isDark, preferences } = usePreferences();
  const styles = getCashflowStyles(palette, isDark, preferences.largeText);
  const vm = useCashflow(kind);

  const isIncome = kind === 'income';
  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const chartColor = isIncome ? '#16A34A' : '#E11D48';
  const signPrefix = isIncome ? '+' : '-';

  return (
    <View
      style={[
        styles.safeArea,
        { paddingTop: Math.max(insets.top, 12) + 12 },
      ]}
    >
      {/* Minimal Top Nav */}
      <View style={styles.topNav}>
        <View style={styles.navLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Budget"
            hitSlop={8}
            onPress={vm.goBack}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <AppIcon
              name="arrow-left"
              size={22}
              color={isDark ? palette.heroText : palette.heroBg}
            />
          </Pressable>
          <Text accessibilityRole="header" style={styles.title}>
            {isIncome ? 'Income' : 'Expenses'}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isIncome ? 'Log income' : 'Log expense'}
          onPress={vm.openNewModal}
          style={({ pressed }) => [
            styles.addCircleBtn,
            pressed && styles.pressed,
          ]}
        >
          <AppIcon name="plus" size={21} color={palette.primaryText} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Open-Canvas Monthly Hero */}
        <View style={styles.heroBlock}>
          <Text style={styles.heroLabel}>This month</Text>
          <Text
            style={
              isIncome ? styles.heroAmountIncome : styles.heroAmountExpense
            }
            numberOfLines={1}
          >
            {formatMinorToMoney(vm.stats.thisMonthMinor, vm.stats.currencyCode)}
          </Text>
          <Text style={styles.heroMeta} numberOfLines={1}>
            All-time{' '}
            {formatMinorToMoney(vm.stats.allTimeMinor, vm.stats.currencyCode)} ·
            Top: {vm.stats.topCategory}
          </Text>
        </View>

        {/* Soft Search Bar */}
        <View style={styles.searchRow}>
          <AppIcon name="search" size={17} color={palette.muted} />
          <TextInput
            value={vm.searchQuery}
            onChangeText={vm.setSearchQuery}
            placeholder={isIncome ? 'Search income' : 'Search expenses'}
            placeholderTextColor={palette.muted}
            style={styles.searchInput}
          />
          {vm.searchQuery.length > 0 ? (
            <Pressable hitSlop={6} onPress={() => vm.setSearchQuery('')}>
              <AppIcon name="x" size={16} color={palette.muted} />
            </Pressable>
          ) : null}
        </View>

        {/* High-Contrast Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          <Pressable
            onPress={() => vm.setSelectedCategory(null)}
            style={[
              styles.filterChip,
              vm.selectedCategory === null && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterChipText,
                vm.selectedCategory === null && styles.filterChipTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>
          {categories.map((cat) => {
            const active = vm.selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => vm.setSelectedCategory(active ? null : cat)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {vm.errorMessage ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{vm.errorMessage}</Text>
          </View>
        ) : null}

        {/* Activity Chart */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Activity</Text>
            <Text style={styles.chartSub}>Last 6 months</Text>
          </View>
          <IncomeAreaChart
            data={vm.stats.series}
            currencyCode={vm.stats.currencyCode}
            strokeColor={chartColor}
            gridColor={palette.border}
            labelColor={palette.muted}
          />
        </View>

        {/* Grouped Records List */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionHeading}>
              {isIncome ? 'Income records' : 'Expense records'}
            </Text>
            <Text style={styles.sectionCount}>
              {vm.stats.entriesCount}{' '}
              {vm.stats.entriesCount === 1 ? 'entry' : 'entries'}
            </Text>
          </View>

          <View style={styles.listCard}>
            {vm.isLoading ? (
              <SkeletonListCard rows={4} />
            ) : vm.records.length === 0 ? (
              <View style={styles.emptyBox}>
                <AppIcon
                  name={isIncome ? 'trending-up' : 'trending-down'}
                  size={24}
                  color={palette.muted}
                />
                <Text style={styles.emptyTitle}>
                  {isIncome ? 'No income yet' : 'No expenses yet'}
                </Text>
                <Text style={styles.emptyBody}>
                  {isIncome
                    ? 'Tap + to log earnings and split them into envelopes.'
                    : 'Tap + to log an expense — auto-deducts from Extra Money.'}
                </Text>
              </View>
            ) : (
              vm.records.map((rec, idx) => {
                const meta = [
                  formatIsoDate(rec.occurredAt),
                  rec.categoryName,
                  !isIncome ? rec.envelopeName : null,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <View key={rec.id}>
                    {idx > 0 ? <View style={styles.recordDivider} /> : null}
                    <Pressable
                      onPress={() => vm.setPreviewRecord(rec)}
                      style={({ pressed }) => [
                        styles.recordRow,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.recordLeft}>
                        <Text style={styles.recordSource} numberOfLines={1}>
                          {rec.source}
                        </Text>
                        <Text style={styles.recordMeta} numberOfLines={1}>
                          {meta}
                        </Text>
                        {rec.notes ? (
                          <Text style={styles.recordNotes} numberOfLines={1}>
                            {rec.notes}
                          </Text>
                        ) : null}
                      </View>

                      <Text
                        style={
                          isIncome ? styles.amountIncome : styles.amountExpense
                        }
                      >
                        {signPrefix}{' '}
                        {formatMinorToMoney(rec.amountMinor, rec.currencyCode)}
                      </Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      <CashflowPreviewSheet
        isIncome={isIncome}
        vm={vm}
        styles={styles}
        mutedColor={palette.muted}
      />

      <CashflowFormSheet
        isIncome={isIncome}
        vm={vm}
        styles={styles}
        mutedColor={palette.muted}
      />
    </View>
  );
}
