import { useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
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

import { AppIcon } from '../components/AppIcon';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import {
  formatDueDate,
  type RecurringCadence,
} from '../logic/finance/recurringRules';
import { useRecurring } from '../logic/finance/useRecurring';
import { getFinanceToolsStyles } from '../styles/financeTools.styles';

const CADENCES: { id: RecurringCadence; name: string }[] = [
  { id: 'monthly', name: 'Monthly' },
  { id: 'weekly', name: 'Weekly' },
];

export function RecurringScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedRecurringScreen /> : null;
}

function UnlockedRecurringScreen() {
  const recurring = useRecurring();
  const { palette, isDark, preferences } = usePreferences();
  const styles = getFinanceToolsStyles(palette, isDark, preferences.largeText);
  const [newRuleOpen, setNewRuleOpen] = useState(false);

  const selectedWallet = recurring.wallets.find(
    (item) => item.id === recurring.walletId
  );
  const matchingEnvelopes = recurring.envelopes.filter(
    (item) => item.currencyCode === selectedWallet?.currencyCode
  );

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/finance/tools');
  }

  async function handleSaveRule() {
    await recurring.saveRule();
    setNewRuleOpen(false);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          disabled={recurring.busy}
          onPress={goBack}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <AppIcon name="arrow-left" size={20} color={palette.text} />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text accessibilityRole="header" style={styles.title}>
            Recurring Bills
          </Text>
          <Text style={styles.subtitle}>
            Approve due bills & manage scheduled expenses
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New recurring expense"
          onPress={() => setNewRuleOpen(true)}
          style={({ pressed }) => [
            styles.headerPlusBtn,
            pressed && styles.pressed,
          ]}
        >
          <AppIcon name="plus" size={22} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Status Card */}
        <View style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>Pending approvals</Text>
          <Text style={styles.heroAmount}>{recurring.pending.length}</Text>
          <Text style={styles.heroSub}>
            {recurring.pending.length === 0
              ? 'All caught up — due bills wait for your approval before posting.'
              : `${recurring.pending.length} scheduled ${recurring.pending.length === 1 ? 'bill needs' : 'bills need'} your approval.`}
          </Text>
        </View>

        {recurring.busy ? (
          <ActivityIndicator
            accessibilityLabel="Updating recurring bills"
            color={palette.primary}
          />
        ) : null}

        {recurring.error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{recurring.error}</Text>
          </View>
        ) : null}

        {recurring.message ? (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>{recurring.message}</Text>
          </View>
        ) : null}

        {recurring.pendingOverspend ? (
          <View accessibilityRole="alert" style={styles.warningBanner}>
            <Text style={styles.warningTitle}>Overspend warning</Text>
            <Text style={styles.warningBody}>
              {recurring.pendingOverspend.warning.envelopeName} has{' '}
              {formatMinorToMoney(
                recurring.pendingOverspend.warning.currentAvailableMinor,
                recurring.pendingOverspend.warning.currencyCode
              )}{' '}
              left. Approving exceeds it by{' '}
              {formatMinorToMoney(
                recurring.pendingOverspend.warning.shortfallMinor,
                recurring.pendingOverspend.warning.currencyCode
              )}
              .
            </Text>
            <View style={styles.chipRow}>
              <Pressable
                onPress={recurring.clearOverspend}
                style={[styles.btnSecondary, { height: 40 }]}
              >
                <Text style={styles.btnSecondaryText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={recurring.busy}
                onPress={() => {
                  const id = recurring.pendingOverspend?.occurrenceId;
                  if (id) void recurring.approve(id, true);
                }}
                style={[styles.btnPrimary, { height: 40 }]}
              >
                <Text style={styles.btnPrimaryText}>Confirm overspend</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {recurring.pending.length > 0 ? (
          <View style={styles.panelCard}>
            <View style={styles.panelHeader}>
              <Text style={styles.panelHeaderTitle}>Due for approval</Text>
              <Text style={styles.rowMeta}>{recurring.pending.length}</Text>
            </View>
            {recurring.pending.map((item, index) => (
              <View
                key={item.id}
                style={[styles.activityRow, index > 0 && styles.listDivider]}
              >
                <View style={styles.activityTop}>
                  <Text style={styles.rowTitle}>{item.ruleName}</Text>
                  <Text style={styles.rowAmount}>
                    {formatMinorToMoney(item.amountMinor, item.currencyCode)}
                  </Text>
                </View>
                <Text style={styles.rowMeta}>
                  Due {formatDueDate(item.dueAt)} · {item.walletName}
                  {item.categoryName ? ` · ${item.categoryName}` : ''}
                  {item.envelopeName ? ` · ${item.envelopeName}` : ''}
                </Text>
                <View style={[styles.chipRow, { marginTop: 4 }]}>
                  <Pressable
                    disabled={recurring.busy}
                    onPress={() => void recurring.approve(item.id, false)}
                    style={[styles.btnPrimary, { flex: 1, height: 38 }]}
                  >
                    <Text style={styles.btnPrimaryText}>Approve</Text>
                  </Pressable>
                  <Pressable
                    disabled={recurring.busy}
                    onPress={() => void recurring.skip(item.id)}
                    style={[styles.btnSecondary, { height: 38 }]}
                  >
                    <Text style={styles.btnSecondaryText}>Skip</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelHeaderTitle}>Recurring rules</Text>
            <Pressable
              onPress={() => setNewRuleOpen(true)}
              style={({ pressed }) => [
                styles.panelActionBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.panelActionText}>+ New bill</Text>
            </Pressable>
          </View>

          {recurring.rules.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <AppIcon name="calendar" size={24} color={palette.primary} />
              </View>
              <Text style={styles.emptyTitle}>No recurring bills yet</Text>
              <Text style={styles.emptyBody}>
                Schedule monthly rent, internet, or subscriptions so they never
                catch you off guard.
              </Text>
              <Pressable
                onPress={() => setNewRuleOpen(true)}
                style={({ pressed }) => [
                  styles.emptyCta,
                  pressed && styles.pressed,
                ]}
              >
                <AppIcon name="plus" size={16} color="#FFFFFF" />
                <Text style={styles.emptyCtaText}>New recurring bill</Text>
              </Pressable>
            </View>
          ) : (
            recurring.rules.map((rule, index) => (
              <View
                key={rule.id}
                style={[styles.activityRow, index > 0 && styles.listDivider]}
              >
                <View style={styles.activityTop}>
                  <Text style={styles.rowTitle}>{rule.name}</Text>
                  <Text style={styles.rowAmount}>
                    {formatMinorToMoney(rule.amountMinor, rule.currencyCode)}
                  </Text>
                </View>
                <Text style={styles.rowMeta}>
                  {rule.cadence === 'weekly' ? 'Weekly' : 'Monthly'} ·{' '}
                  {rule.walletName}
                  {rule.categoryName ? ` · ${rule.categoryName}` : ''}
                </Text>
                <View style={styles.activityTop}>
                  <View
                    style={[
                      styles.kindPill,
                      rule.isActive
                        ? styles.kindPillIncome
                        : styles.kindPillExpense,
                    ]}
                  >
                    <Text
                      style={
                        rule.isActive
                          ? styles.kindPillTextIncome
                          : styles.kindPillTextExpense
                      }
                    >
                      {rule.isActive ? 'Active' : 'Paused'}
                      {rule.nextDueAt
                        ? ` · Next ${formatDueDate(rule.nextDueAt)}`
                        : ''}
                    </Text>
                  </View>
                  <Pressable
                    disabled={recurring.busy}
                    onPress={() =>
                      void recurring.toggleRule(rule.id, rule.isActive === 0)
                    }
                    style={styles.reverseBtn}
                  >
                    <Text style={styles.reverseBtnText}>
                      {rule.isActive ? 'Pause' : 'Resume'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* New Recurring Expense Pop-Up Modal */}
      <Modal
        visible={newRuleOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNewRuleOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New recurring bill</Text>
              <Pressable onPress={() => setNewRuleOpen(false)}>
                <AppIcon name="x" size={18} color={palette.muted} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Bill name</Text>
                <TextInput
                  value={recurring.name}
                  onChangeText={recurring.setName}
                  placeholder="e.g. Internet, Rent, Spotify"
                  placeholderTextColor={palette.muted}
                  style={styles.input}
                  maxLength={120}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Wallet</Text>
                {recurring.wallets.length === 0 ? (
                  <Text style={styles.rowMeta}>
                    Add a wallet in Finance Tools first.
                  </Text>
                ) : (
                  <View style={styles.chipRow}>
                    {recurring.wallets.map((w) => {
                      const active = recurring.walletId === w.id;
                      return (
                        <Pressable
                          key={w.id}
                          onPress={() => recurring.setWalletId(w.id)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {w.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Expense category</Text>
                {recurring.categories.length === 0 ? (
                  <Text style={styles.rowMeta}>
                    Add an expense category in Finance Tools first.
                  </Text>
                ) : (
                  <View style={styles.chipRow}>
                    {recurring.categories.map((c) => {
                      const active = recurring.categoryId === c.id;
                      return (
                        <Pressable
                          key={c.id}
                          onPress={() => recurring.setCategoryId(c.id)}
                          style={[styles.chip, active && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {c.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              {selectedWallet && matchingEnvelopes.length > 0 ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Envelope (optional)</Text>
                  <View style={styles.chipRow}>
                    {[{ id: '', name: 'None' }, ...matchingEnvelopes].map(
                      (e) => {
                        const active = recurring.envelopeId === e.id;
                        return (
                          <Pressable
                            key={e.id || 'none'}
                            onPress={() => recurring.setEnvelopeId(e.id)}
                            style={[styles.chip, active && styles.chipActive]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                active && styles.chipTextActive,
                              ]}
                            >
                              {e.name}
                            </Text>
                          </Pressable>
                        );
                      }
                    )}
                  </View>
                </View>
              ) : null}

              <View style={styles.kpiRow}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>
                    Amount ({selectedWallet?.currencyCode ?? 'PHP'})
                  </Text>
                  <TextInput
                    value={recurring.amount}
                    onChangeText={recurring.setAmount}
                    placeholder="0.00"
                    placeholderTextColor={palette.muted}
                    keyboardType="decimal-pad"
                    style={styles.input}
                  />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>First due date</Text>
                  <TextInput
                    value={recurring.firstDueDate}
                    onChangeText={recurring.setFirstDueDate}
                    placeholder="2026-12-02"
                    placeholderTextColor={palette.muted}
                    maxLength={10}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Schedule</Text>
                <View style={styles.chipRow}>
                  {CADENCES.map((c) => {
                    const active = recurring.cadence === c.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => recurring.setCadence(c.id)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {c.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => setNewRuleOpen(false)}
                style={({ pressed }) => [
                  styles.btnSecondary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.btnSecondaryText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={
                  recurring.busy ||
                  !recurring.walletId ||
                  !recurring.categoryId ||
                  !recurring.name.trim()
                }
                onPress={() => void handleSaveRule()}
                style={({ pressed }) => [
                  styles.btnPrimary,
                  pressed && styles.pressed,
                  (recurring.busy ||
                    !recurring.walletId ||
                    !recurring.categoryId ||
                    !recurring.name.trim()) &&
                    styles.disabled,
                ]}
              >
                <Text style={styles.btnPrimaryText}>Save rule</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
