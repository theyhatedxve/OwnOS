import { useState } from 'react';
import { router } from 'expo-router';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../AppIcon';
import { usePreferences } from '../../context/PreferencesContext';
import { FinanceQuickCashflowSheet } from '../FinanceQuickCashflowSheets';
import { ReceiptScanSheet } from '../ReceiptScanSheet';
import { TransferFundsSheet } from '../TransferFundsSheet';
import { DEFAULT_CURRENCY_CODE } from '../../logic/finance/moneyMath';
import { type Styles, type Finance } from './FinanceControls';

export function BudgetQuickActions({
  styles,
  finance,
  isDark,
  onSaved,
}: {
  styles: Styles;
  finance: Finance;
  isDark: boolean;
  onSaved: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { palette } = usePreferences();
  const [fabMenuOpen, setFabMenuOpen] = useState(false);
  const [quickCashflowKind, setQuickCashflowKind] = useState<
    'income' | 'expense' | null
  >(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const primaryCurrency =
    finance.summary?.currencies[0]?.currencyCode ?? DEFAULT_CURRENCY_CODE;
  const activeWallets = finance.wallets.filter((w) => !w.isArchived);

  function openQuickModal(
    kind: 'income' | 'expense' | 'receipt' | 'transfer'
  ) {
    setFabMenuOpen(false);
    if (kind === 'income' || kind === 'expense') {
      setQuickCashflowKind(kind);
      return;
    }
    if (kind === 'receipt') {
      setReceiptOpen(true);
      return;
    }
    setTransferOpen(true);
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quick budget actions"
        onPress={() => setFabMenuOpen((prev) => !prev)}
        style={({ pressed }) => [
          styles.fab,
          { bottom: Math.max(insets.bottom, 16) + 8 },
          pressed && styles.pressed,
        ]}
      >
        <AppIcon
          name={fabMenuOpen ? 'x' : 'plus'}
          size={24}
          color="#FFFFFF"
        />
      </Pressable>

      {/* FAB Speed-Dial Pop-up Menu */}
      <Modal
        visible={fabMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFabMenuOpen(false)}
      >
        <Pressable
          style={[
            styles.fabMenuBackdrop,
            { paddingBottom: Math.max(insets.bottom, 16) + 78 },
          ]}
          onPress={() => setFabMenuOpen(false)}
        >
          <Pressable
            style={styles.fabMenuSheet}
            onPress={() => undefined}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => openQuickModal('income')}
              style={({ pressed }) => [
                styles.fabMenuItem,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.fabMenuIcon,
                  { backgroundColor: isDark ? '#122B1E' : '#ECFDF3' },
                ]}
              >
                <AppIcon
                  name="trending-up"
                  size={18}
                  color={isDark ? '#4ADE80' : '#15803D'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fabMenuTitle}>Add income</Text>
                <Text style={styles.fabMenuSub}>
                  Quick log earnings
                </Text>
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => openQuickModal('expense')}
              style={({ pressed }) => [
                styles.fabMenuItem,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.fabMenuIcon,
                  { backgroundColor: isDark ? '#351420' : '#FFF1F2' },
                ]}
              >
                <AppIcon
                  name="trending-down"
                  size={18}
                  color={isDark ? '#FB7185' : '#BE123C'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fabMenuTitle}>Add expense</Text>
                <Text style={styles.fabMenuSub}>
                  Quick log to Extra Money
                </Text>
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => openQuickModal('receipt')}
              style={({ pressed }) => [
                styles.fabMenuItem,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.fabMenuIcon,
                  { backgroundColor: palette.primaryLight },
                ]}
              >
                <AppIcon
                  name="notes"
                  size={18}
                  color={palette.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fabMenuTitle}>Scan receipt</Text>
                <Text style={styles.fabMenuSub}>
                  Capture &amp; log expense
                </Text>
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => openQuickModal('transfer')}
              style={({ pressed }) => [
                styles.fabMenuItem,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.fabMenuIcon,
                  { backgroundColor: isDark ? '#172554' : '#EFF6FF' },
                ]}
              >
                <AppIcon
                  name="refresh-cw"
                  size={18}
                  color={isDark ? '#60A5FA' : '#2563EB'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fabMenuTitle}>Transfer funds</Text>
                <Text style={styles.fabMenuSub}>Move between wallets</Text>
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setFabMenuOpen(false);
                router.push('/finance/calculator');
              }}
              style={({ pressed }) => [
                styles.fabMenuItem,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.fabMenuIcon,
                  { backgroundColor: palette.primaryLight },
                ]}
              >
                <AppIcon
                  name="wand"
                  size={18}
                  color={palette.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fabMenuTitle}>Calculator</Text>
                <Text style={styles.fabMenuSub}>
                  Affordability &amp; budget split
                </Text>
              </View>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Quick Add Income / Expense reusing CashflowFormSheet */}
      <FinanceQuickCashflowSheet
        kind={quickCashflowKind}
        onClose={() => setQuickCashflowKind(null)}
        onSaved={onSaved}
      />

      {/* Receipt Scanner Bottom Sheet */}
      <ReceiptScanSheet
        visible={receiptOpen}
        currencyCode={primaryCurrency}
        wallets={activeWallets}
        onClose={() => setReceiptOpen(false)}
        onSaved={onSaved}
      />

      {/* Transfer Funds Bottom Sheet */}
      <TransferFundsSheet
        visible={transferOpen}
        wallets={activeWallets}
        defaultCurrency={primaryCurrency}
        onClose={() => setTransferOpen(false)}
        onSaved={onSaved}
      />
    </>
  );
}
