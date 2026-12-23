import { useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../components/AppIcon';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useFinance, type FinancePage } from '../logic/finance/useFinance';
import { getFinanceStyles } from '../styles/finance.styles';
import { Action } from '../components/finance/FinanceControls';
import {
  WalletForm,
  CategoryForm,
  WalletEditForm,
  CategoryEditForm,
} from '../components/finance/FinanceCatalogForms';
import { TransactionForm } from '../components/finance/TransactionForm';
import { BudgetQuickActions } from '../components/finance/BudgetQuickActions';
import { BudgetOverview } from '../components/finance/BudgetOverview';

const TITLE: Record<FinancePage, string> = {
  overview: 'Budget',
  wallet: 'New wallet',
  category: 'New category',
  transaction: 'Add expense',
  walletEdit: 'Edit wallet',
  categoryEdit: 'Edit category',
};

type ScreenProps = { page: FinancePage; id?: string };

export function FinanceScreen({ page, id }: ScreenProps) {
  const { status } = useAuth();
  return status === 'unlocked' ? (
    <UnlockedFinanceScreen page={page} id={id} />
  ) : null;
}

function UnlockedFinanceScreen({ page, id }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { palette, isDark, preferences } = usePreferences();
  const styles = getFinanceStyles(palette, preferences.largeText, isDark);
  const finance = useFinance(page);
  const [refreshTick, setRefreshTick] = useState(0);

  const wallet =
    page === 'walletEdit'
      ? finance.wallets.find((item) => item.id === id)
      : undefined;
  const category =
    page === 'categoryEdit'
      ? finance.categories.find((item) => item.id === id)
      : undefined;

  const headerTitle =
    page === 'transaction' && finance.pendingOverspend
      ? 'Review expense'
      : TITLE[page];

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        page !== 'overview' && { paddingTop: Math.max(insets.top, 12) + 4 },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          disabled={finance.busy}
          onPress={
            page === 'transaction' && finance.pendingOverspend
              ? finance.clearOverspend
              : finance.goBack
          }
          style={styles.backIconButton}
        >
          <AppIcon name="arrow-left" color={palette.primary} size={20} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>
          {headerTitle}
        </Text>
        {page === 'overview' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Finance Tools"
            onPress={() => router.push('/finance/tools')}
            style={({ pressed }) => [
              styles.headerToolBtn,
              pressed && styles.pressed,
            ]}
          >
            <AppIcon name="layout-grid" color={palette.primary} size={16} />
            <Text style={styles.headerToolBtnText}>Tools</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {finance.loading ? (
          <ActivityIndicator
            accessibilityLabel="Loading finance"
            color={palette.primary}
          />
        ) : null}

        {finance.loadError ? (
          <View>
            <Text accessibilityRole="alert" style={styles.error}>
              {finance.loadError}
            </Text>
            <Action styles={styles} label="Retry" onPress={finance.retry} />
          </View>
        ) : null}

        {finance.error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {finance.error}
          </Text>
        ) : null}

        {finance.busy ? (
          <Text accessibilityLiveRegion="polite" style={styles.muted}>
            Saving…
          </Text>
        ) : null}

        {page === 'overview'
          ? (!finance.loading || finance.wallets.length > 0) && (
              <BudgetOverview
                styles={styles}
                finance={finance}
                paletteMuted={palette.muted}
                isDark={isDark}
                refreshTick={refreshTick}
              />
            )
          : null}
        {page === 'wallet' ? (
          <WalletForm styles={styles} finance={finance} />
        ) : null}
        {page === 'category' ? (
          <CategoryForm styles={styles} finance={finance} />
        ) : null}
        {page === 'transaction' ? (
          <TransactionForm styles={styles} finance={finance} />
        ) : null}
        {wallet ? (
          <WalletEditForm
            key={wallet.id}
            styles={styles}
            finance={finance}
            wallet={wallet}
          />
        ) : null}
        {category ? (
          <CategoryEditForm
            key={category.id}
            styles={styles}
            finance={finance}
            category={category}
          />
        ) : null}
        {((page === 'walletEdit' && !wallet) ||
          (page === 'categoryEdit' && !category)) &&
        !finance.loading &&
        !finance.loadError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            This item could not be found.
          </Text>
        ) : null}
      </ScrollView>

      {page === 'overview' ? (
        <BudgetQuickActions
          styles={styles}
          finance={finance}
          isDark={isDark}
          onSaved={() => {
            setRefreshTick((t) => t + 1);
            finance.retry();
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}
