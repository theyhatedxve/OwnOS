import { useState } from 'react';
import { router } from 'expo-router';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '../components/AppIcon';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { createCategory } from '../logic/finance/financeCatalog';
import type { CategoryKind } from '../logic/finance/financeTypes';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { localDateLabel, useFinance } from '../logic/finance/useFinance';
import { getFinanceToolsStyles } from '../styles/financeTools.styles';

type WorkspaceTab = 'categories' | 'activity';

const CATEGORY_TYPES: { id: CategoryKind; name: string }[] = [
  { id: 'expense', name: 'Expense' },
  { id: 'income', name: 'Income' },
];

const ACTIVITY_LABEL = {
  income: 'Income',
  expense: 'Expense',
  transfer: 'Transfer',
  adjustment: 'Adjustment',
};

export function FinanceToolsScreen() {
  const { status } = useAuth();
  if (status !== 'unlocked') return null;
  return <UnlockedFinanceToolsScreen />;
}

function UnlockedFinanceToolsScreen() {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getFinanceToolsStyles(palette, isDark, preferences.largeText);
  const finance = useFinance('overview');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('categories');

  // New Category Pop-Up Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cKind, setCKind] = useState<CategoryKind>('expense');
  const [cError, setCError] = useState<string | null>(null);
  const [cSaving, setCSaving] = useState(false);

  const pendingBills = finance.summary?.pendingBillsCount ?? 0;

  function openCategoryModal() {
    setCName('');
    setCKind('expense');
    setCError(null);
    setCatModalOpen(true);
  }

  async function handleSaveCategory() {
    if (cSaving) return;
    setCSaving(true);
    setCError(null);
    const res = await createCategory({
      name: cName,
      kind: cKind,
    });
    setCSaving(false);

    if (!res.ok) {
      setCError(res.error);
      return;
    }
    setCatModalOpen(false);
    finance.retry();
  }

  const bentoTools: {
    title: string;
    desc: string;
    icon: AppIconName;
    tintBg: string;
    tintColor: string;
    badge?: number;
    fullWidth?: boolean;
    route: '/finance/recurring';
  }[] = [
    {
      title: 'Recurring Bills',
      desc: 'Scheduled bills & due approvals',
      icon: 'calendar',
      tintBg: isDark ? '#3B2D12' : '#FEF3C7',
      tintColor: isDark ? '#FBBF24' : '#B45309',
      badge: pendingBills > 0 ? pendingBills : undefined,
      fullWidth: true,
      route: '/finance/recurring',
    },
  ];

  const tabs: { id: WorkspaceTab; label: string; count: number }[] = [
    { id: 'categories', label: 'Categories', count: finance.categories.length },
    { id: 'activity', label: 'Activity', count: finance.activity.length },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Budget"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/finance');
          }}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <AppIcon name="arrow-left" color={palette.text} size={20} />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text accessibilityRole="header" style={styles.title}>
            Finance Tools
          </Text>
          <Text style={styles.subtitle}>
            Analytics, planning, categories & ledger
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.bentoSection}>
          <Text style={styles.eyebrow}>Planning & insights</Text>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/finance/reports')}
            style={({ pressed }) => [
              styles.featuredCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.heroWaveOuter} />
            <View style={styles.heroWaveInner} />
            <View style={styles.featuredTopRow}>
              <View style={styles.featuredIconBadge}>
                <AppIcon name="notes" size={20} color="#FFFFFF" />
              </View>
              <View style={styles.featuredOpenPill}>
                <Text style={styles.featuredOpenText}>View reports</Text>
                <AppIcon name="chevron-right" size={14} color="#FFFFFF" />
              </View>
            </View>
            <View>
              <Text style={styles.featuredTitle}>Financial Reports</Text>
              <Text style={styles.featuredDesc}>
                Monthly cashflow summaries, category breakdowns, and spending
                trends.
              </Text>
            </View>
          </Pressable>

          <View style={styles.bentoGrid}>
            {bentoTools.map((tool) => (
              <Pressable
                key={tool.route}
                accessibilityRole="button"
                onPress={() => router.push(tool.route)}
                style={({ pressed }) => [
                  styles.bentoCard,
                  { borderTopColor: tool.tintColor },
                  tool.fullWidth && {
                    width: '100%',
                    minHeight: 76,
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderTopWidth: 1,
                    borderLeftWidth: 3.5,
                    borderLeftColor: tool.tintColor,
                  },
                  pressed && styles.pressed,
                ]}
              >
                {tool.fullWidth ? (
                  <>
                    <View
                      style={[
                        styles.bentoIconBox,
                        { backgroundColor: tool.tintBg },
                      ]}
                    >
                      <AppIcon
                        name={tool.icon}
                        size={20}
                        color={tool.tintColor}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bentoTitle} numberOfLines={1}>
                        {tool.title}
                      </Text>
                      <Text style={styles.bentoDesc} numberOfLines={1}>
                        {tool.desc}
                      </Text>
                    </View>
                    {tool.badge ? (
                      <View style={styles.pendingPill}>
                        <Text style={styles.pendingPillText}>
                          {tool.badge} due
                        </Text>
                      </View>
                    ) : (
                      <AppIcon
                        name="chevron-right"
                        size={16}
                        color={palette.muted}
                      />
                    )}
                  </>
                ) : (
                  <>
                    <View style={styles.bentoCardTop}>
                      <View
                        style={[
                          styles.bentoIconBox,
                          { backgroundColor: tool.tintBg },
                        ]}
                      >
                        <AppIcon
                          name={tool.icon}
                          size={20}
                          color={tool.tintColor}
                        />
                      </View>
                      <AppIcon
                        name="chevron-right"
                        size={16}
                        color={palette.muted}
                      />
                    </View>

                    <View>
                      <Text style={styles.bentoTitle} numberOfLines={1}>
                        {tool.title}
                      </Text>
                      <Text style={styles.bentoDesc} numberOfLines={1}>
                        {tool.desc}
                      </Text>
                    </View>
                  </>
                )}
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.workspaceSection}>
          <Text style={styles.eyebrow}>Ledger & setup</Text>

          <View style={styles.segmentBar}>
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setActiveTab(tab.id)}
                  style={[
                    styles.segmentTab,
                    active && styles.segmentTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      active && styles.segmentLabelActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                  <Text
                    style={[
                      styles.segmentCount,
                      active && styles.segmentCountActive,
                    ]}
                  >
                    {tab.count}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeTab === 'categories' ? (
            <View style={styles.panelCard}>
              <View style={styles.panelHeader}>
                <Text style={styles.panelHeaderTitle}>Categories</Text>
                <Pressable
                  onPress={openCategoryModal}
                  style={({ pressed }) => [
                    styles.panelActionBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.panelActionText}>+ Add category</Text>
                </Pressable>
              </View>

              {finance.categories.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <AppIcon
                      name="layout-grid"
                      size={24}
                      color={palette.primary}
                    />
                  </View>
                  <Text style={styles.emptyTitle}>No custom categories</Text>
                  <Text style={styles.emptyBody}>
                    Create custom income and expense categories for reports.
                  </Text>
                  <Pressable
                    onPress={openCategoryModal}
                    style={({ pressed }) => [
                      styles.emptyCta,
                      pressed && styles.pressed,
                    ]}
                  >
                    <AppIcon name="plus" size={16} color="#FFFFFF" />
                    <Text style={styles.emptyCtaText}>Add category</Text>
                  </Pressable>
                </View>
              ) : (
                finance.categories.map((category, index) => (
                  <Pressable
                    key={category.id}
                    onPress={() =>
                      router.push({
                        pathname: '/finance/categories/[categoryId]',
                        params: { categoryId: category.id },
                      })
                    }
                    style={({ pressed }) => [
                      styles.listRow,
                      index > 0 && styles.listDivider,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.rowLeft}>
                      <Text style={styles.rowTitle}>{category.name}</Text>
                      {category.parentId ? (
                        <Text style={styles.rowMeta}>
                          {finance.categories.find(
                            (item) => item.id === category.parentId
                          )?.name ?? 'Parent category'}
                        </Text>
                      ) : null}
                    </View>
                    <View
                      style={[
                        styles.kindPill,
                        category.kind === 'income'
                          ? styles.kindPillIncome
                          : styles.kindPillExpense,
                      ]}
                    >
                      <Text
                        style={
                          category.kind === 'income'
                            ? styles.kindPillTextIncome
                            : styles.kindPillTextExpense
                        }
                      >
                        {ACTIVITY_LABEL[category.kind]}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </View>
          ) : null}

          {activeTab === 'activity' ? (
            <View style={styles.panelCard}>
              <View style={styles.panelHeader}>
                <Text style={styles.panelHeaderTitle}>Recent activity</Text>
                <Text style={styles.rowMeta}>
                  {finance.activity.length} shown
                </Text>
              </View>

              {finance.activity.length === 0 ? (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <AppIcon name="clock" size={24} color={palette.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>No ledger activity yet</Text>
                  <Text style={styles.emptyBody}>
                    Income, expenses, and transfers will appear here once
                    logged.
                  </Text>
                </View>
              ) : (
                finance.activity.map((entry, index) => (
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
                          ? `${ACTIVITY_LABEL[entry.kind]} reversal`
                          : ACTIVITY_LABEL[entry.kind]}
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
                      {entry.category ? ` · ${entry.category}` : ''}
                      {entry.envelope ? ` · ${entry.envelope}` : ''}
                      {' · '}
                      {localDateLabel(new Date(entry.occurredAt))}
                    </Text>
                    {entry.memo ? (
                      <Text style={styles.rowMeta}>{entry.memo}</Text>
                    ) : null}
                    {entry.reversed ? (
                      <Text style={styles.rowMeta}>Reversed</Text>
                    ) : null}
                    {!entry.reversed && entry.sourceKind !== 'reversal' ? (
                      <Pressable
                        disabled={finance.busy}
                        onPress={() =>
                          Alert.alert(
                            'Reverse this transaction?',
                            'This adds a reversal and keeps the original in your history.',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Reverse',
                                style: 'destructive',
                                onPress: () => {
                                  void finance.reverse(entry.id);
                                },
                              },
                            ]
                          )
                        }
                        style={({ pressed }) => [
                          styles.reverseBtn,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={styles.reverseBtnText}>
                          Reverse transaction
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ))
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* New Category Pop-Up Modal */}
      <Modal
        visible={catModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCatModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New category</Text>
              <Pressable onPress={() => setCatModalOpen(false)}>
                <AppIcon name="x" size={18} color={palette.muted} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Category name</Text>
                <TextInput
                  value={cName}
                  onChangeText={setCName}
                  placeholder="e.g. Dining, Freelance, Utilities"
                  placeholderTextColor={palette.muted}
                  style={styles.input}
                  maxLength={120}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Category type</Text>
                <View style={styles.chipRow}>
                  {CATEGORY_TYPES.map((t) => {
                    const active = cKind === t.id;
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => setCKind(t.id)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {t.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {cError ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{cError}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => setCatModalOpen(false)}
                style={({ pressed }) => [
                  styles.btnSecondary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.btnSecondaryText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={cSaving}
                onPress={() => void handleSaveCategory()}
                style={({ pressed }) => [
                  styles.btnPrimary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.btnPrimaryText}>
                  {cSaving ? 'Saving...' : 'Save category'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
