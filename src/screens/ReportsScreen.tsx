import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import type { ReportKindFilter } from '../logic/finance/financeReports';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { localDateLabel } from '../logic/finance/useFinance';
import { useFinanceReports } from '../logic/finance/useGoalsAndReports';
import { getFinanceToolsStyles } from '../styles/financeTools.styles';

const KIND_OPTIONS: { id: ReportKindFilter; name: string }[] = [
  { id: 'all', name: 'All' },
  { id: 'expense', name: 'Expense' },
  { id: 'income', name: 'Income' },
  { id: 'transfer', name: 'Transfer' },
];

export function ReportsScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedReportsScreen /> : null;
}

function UnlockedReportsScreen() {
  const reports = useFinanceReports();
  const { palette, isDark, preferences } = usePreferences();
  const styles = getFinanceToolsStyles(palette, isDark, preferences.largeText);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/finance/tools');
  }

  const categories = reports.report?.categories ?? [];
  const transactions = reports.report?.transactions ?? [];
  const maxCatMinor = Math.max(1, ...categories.map((c) => c.totalMinor));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={goBack}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <AppIcon name="arrow-left" size={20} color={palette.text} />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text accessibilityRole="header" style={styles.title}>
            Reports & Search
          </Text>
          <Text style={styles.subtitle}>
            Filter cashflow by month, category, or keyword
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Filter Card */}
        <View style={styles.card}>
          <View style={styles.searchBox}>
            <AppIcon name="search" size={18} color={palette.muted} />
            <TextInput
              value={reports.search}
              onChangeText={reports.setSearch}
              placeholder="Search memo, wallet, category, or envelope..."
              placeholderTextColor={palette.muted}
              maxLength={100}
              style={styles.searchInput}
            />
            {reports.search.length > 0 ? (
              <Pressable onPress={() => reports.setSearch('')}>
                <AppIcon name="x" size={16} color={palette.muted} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Month (YYYY-MM, blank for all)</Text>
            <TextInput
              value={reports.month}
              onChangeText={reports.setMonth}
              placeholder="2026-12"
              placeholderTextColor={palette.muted}
              maxLength={7}
              autoCorrect={false}
              style={styles.input}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Type</Text>
            <View style={styles.chipRow}>
              {KIND_OPTIONS.map((item) => {
                const active = reports.kind === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    onPress={() => reports.setKind(item.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {item.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => void reports.runReport()}
            style={({ pressed }) => [
              styles.btnPrimary,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.btnPrimaryText}>Apply filters</Text>
          </Pressable>
        </View>

        {reports.loading ? (
          <ActivityIndicator
            accessibilityLabel="Loading finance report"
            color={palette.primary}
          />
        ) : null}

        {reports.error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{reports.error}</Text>
          </View>
        ) : null}

        {reports.report ? (
          <>
            <View style={styles.kpiRow}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Categories</Text>
                <Text style={styles.kpiValue}>{categories.length}</Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>Transactions</Text>
                <Text style={styles.kpiValue}>{transactions.length}</Text>
              </View>
            </View>

            <View style={styles.panelCard}>
              <View style={styles.panelHeader}>
                <Text style={styles.panelHeaderTitle}>Category breakdown</Text>
                <Text style={styles.rowMeta}>
                  {reports.month.trim() || 'All time'}
                </Text>
              </View>

              {categories.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <AppIcon name="notes" size={22} color={palette.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>No category totals</Text>
                  <Text style={styles.emptyBody}>
                    Log income or expenses, or widen your month/type filter.
                  </Text>
                </View>
              ) : (
                categories.map((row, index) => {
                  const pct = Math.max(
                    6,
                    Math.round((row.totalMinor / maxCatMinor) * 100)
                  );
                  return (
                    <View
                      key={`${row.currencyCode}-${row.kind}-${row.categoryName}`}
                      style={[
                        styles.activityRow,
                        index > 0 && styles.listDivider,
                      ]}
                    >
                      <View style={styles.activityTop}>
                        <View style={styles.rowLeft}>
                          <Text style={styles.rowTitle}>{row.categoryName}</Text>
                          <Text style={styles.rowMeta}>
                            {row.kind === 'income' ? 'Income' : 'Expense'} ·{' '}
                            {row.count === 1 ? '1 entry' : `${row.count} entries`}
                          </Text>
                        </View>
                        <Text style={styles.rowAmount}>
                          {formatMinorToMoney(row.totalMinor, row.currencyCode)}
                        </Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            row.kind === 'income'
                              ? styles.progressFillSuccess
                              : styles.progressFill,
                            { width: `${pct}%` },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            <View style={styles.panelCard}>
              <View style={styles.panelHeader}>
                <Text style={styles.panelHeaderTitle}>
                  Matching transactions
                </Text>
                <Text style={styles.rowMeta}>{transactions.length}</Text>
              </View>

              {transactions.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <AppIcon name="search" size={22} color={palette.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>No matching entries</Text>
                  <Text style={styles.emptyBody}>
                    Try clearing the search box or switching to All types.
                  </Text>
                </View>
              ) : (
                transactions.map((entry, index) => (
                  <View
                    key={entry.id}
                    style={[
                      styles.activityRow,
                      index > 0 && styles.listDivider,
                    ]}
                  >
                    <View style={styles.activityTop}>
                      <Text style={styles.rowTitle}>
                        {entry.sourceKind === 'reversal'
                          ? `${entry.kind} reversal`
                          : entry.category || entry.kind}
                      </Text>
                      <Text style={styles.rowAmount}>
                        {formatMinorToMoney(
                          entry.amountMinor,
                          entry.currencyCode
                        )}
                      </Text>
                    </View>
                    <Text style={styles.rowMeta}>
                      {entry.destinationWallet
                        ? `${entry.wallet} to ${entry.destinationWallet}`
                        : entry.wallet}
                      {entry.envelope ? ` · ${entry.envelope}` : ''}
                      {' · '}
                      {localDateLabel(new Date(entry.occurredAt))}
                    </Text>
                    {entry.memo ? (
                      <Text style={styles.rowMeta}>{entry.memo}</Text>
                    ) : null}
                  </View>
                ))
              )}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
