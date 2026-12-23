import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { AppIcon } from '../AppIcon';
import { NewWalletSheet } from '../NewWalletSheet';
import { createAccount } from '../../logic/finance/financeCatalog';
import { type AccountType } from '../../logic/finance/financeTypes';
import { DEFAULT_CURRENCY_CODE, parseMoneyInputToMinor } from '../../logic/finance/moneyMath';
import { type Styles, type Finance, WALLET_TYPES, Action } from './FinanceControls';

function walletBrandTheme(
  name: string,
  type: AccountType
): { bg: string; badgeText: string; monogram: string } {
  const n = name.trim().toLowerCase();
  let bg =
    type === 'cash'
      ? '#15803D'
      : type === 'bank'
        ? '#1E40AF'
        : type === 'ewallet'
          ? '#7525D8'
          : '#475569';
  let badgeText = '#FFFFFF';

  if (n.includes('gcash')) bg = '#007DFE';
  else if (n.includes('maya')) bg = '#00B25A';
  else if (n.includes('maribank') || n.includes('seabank')) bg = '#F95E1B';
  else if (n.includes('atome')) {
    bg = '#1F242D';
    badgeText = '#E2F632';
  } else if (n.includes('landbank')) bg = '#007A3D';
  else if (n.includes('bdo')) bg = '#0033A0';
  else if (n.includes('bpi')) bg = '#B11116';
  else if (n.includes('unionbank') || n === 'ub') bg = '#F37021';
  else if (n.includes('metrobank')) bg = '#1E3A8A';
  else if (n.includes('gotyme')) bg = '#00A8B5';
  else if (n.includes('rcbc')) bg = '#0C4A6E';
  else if (n.includes('pnb')) bg = '#1D4ED8';
  else if (n.includes('chinabank')) bg = '#991B1B';
  else if (n.includes('security')) bg = '#0F3D75';
  else if (n.includes('shopee')) bg = '#EE4D2D';
  else if (n.includes('grab')) bg = '#00B14F';
  else if (n.includes('coins')) bg = '#0B5ED7';
  else if (n.includes('paypal')) bg = '#003087';

  const words = name.trim().split(/\s+/).filter(Boolean);
  const monogram =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : (words[0]?.slice(0, 2) ?? 'WL').toUpperCase();

  return { bg, badgeText, monogram };
}

export function BudgetWallets({
  styles,
  finance,
  currencyCode,
  displayMoney,
}: {
  styles: Styles;
  finance: Finance;
  currencyCode: string;
  displayMoney: (minor: number, code: string) => string;
}) {
  // New Wallet Pop-Up Modal State
  const [newWalletOpen, setNewWalletOpen] = useState(false);
  const [wName, setWName] = useState('');
  const [wType, setWType] = useState<AccountType>('cash');
  const [wCurrency, setWCurrency] = useState(DEFAULT_CURRENCY_CODE);
  const [wOpening, setWOpening] = useState('');
  const [wError, setWError] = useState<string | null>(null);
  const [wSaving, setWSaving] = useState(false);

  function openNewWalletModal() {
    setWName('');
    setWType('cash');
    setWCurrency(currencyCode);
    setWOpening('');
    setWError(null);
    setNewWalletOpen(true);
  }

  async function handleCreateWallet() {
    if (wSaving) return;
    const openingRaw = wOpening.trim();
    let openingMinor = 0;
    if (openingRaw) {
      const parsed = parseMoneyInputToMinor(openingRaw, true, wCurrency);
      if (!parsed.ok) {
        setWError(parsed.error);
        return;
      }
      openingMinor = parsed.data;
    }

    setWSaving(true);
    setWError(null);
    const res = await createAccount({
      name: wName,
      accountType: wType,
      currencyCode: wCurrency,
      openingBalanceMinor: openingMinor,
    });
    setWSaving(false);

    if (!res.ok) {
      setWError(res.error);
      return;
    }
    setNewWalletOpen(false);
    finance.retry();
  }

  return (
    <>
      {/* Wallets Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleCluster}>
            <View style={styles.sectionIconTile}>
              <AppIcon name="budget" size={15} color="#7525D8" />
            </View>
            <Text accessibilityRole="header" style={styles.sectionEyebrow}>
              Wallets
            </Text>
            <View style={styles.sectionCountPill}>
              <Text style={styles.sectionCountText}>
                {finance.wallets.length}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={openNewWalletModal}
            style={({ pressed }) => [
              styles.sectionPillBtn,
              pressed && styles.pressed,
            ]}
          >
            <AppIcon name="plus" size={14} color="#7525D8" />
            <Text style={styles.sectionPillBtnText}>Add wallet</Text>
          </Pressable>
        </View>

        {finance.wallets.length === 0 ? (
          <View style={styles.walletEmptyCard}>
            <View style={styles.walletEmptyIcon}>
              <AppIcon name="budget" size={22} color="#7525D8" />
            </View>
            <Text style={styles.walletEmptyTitle}>No wallets yet</Text>
            <Text style={styles.walletEmptyBody}>
              Add cash, bank, or e-wallet accounts. Opening balances
              automatically add to your Available Balance.
            </Text>
            <Action
              styles={styles}
              label="+ Add wallet"
              primary
              onPress={openNewWalletModal}
            />
          </View>
        ) : (
          <View style={styles.walletGrid}>
            {finance.wallets.map((wallet) => {
              const brand = walletBrandTheme(wallet.name, wallet.accountType);
              const typeLabel =
                WALLET_TYPES.find((t) => t.id === wallet.accountType)?.name ??
                wallet.accountType;
              return (
                <Pressable
                  key={wallet.id}
                  accessibilityRole="button"
                  accessibilityHint="Edit wallet"
                  onPress={() =>
                    router.push({
                      pathname: '/finance/accounts/[accountId]',
                      params: { accountId: wallet.id },
                    })
                  }
                  style={({ pressed }) => [
                    styles.walletSquareCard,
                    { backgroundColor: brand.bg },
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.walletCardGlow} />

                  <View style={styles.walletSquareTop}>
                    <View style={styles.walletMonogramBox}>
                      <Text
                        style={[
                          styles.walletMonogramText,
                          { color: brand.badgeText },
                        ]}
                      >
                        {brand.monogram}
                      </Text>
                    </View>
                    <View style={styles.walletTypeBadge}>
                      <Text style={styles.walletTypeText}>{typeLabel}</Text>
                    </View>
                  </View>

                  <View style={styles.walletSquareBody}>
                    <Text style={styles.walletName} numberOfLines={1}>
                      {wallet.name}
                    </Text>
                    <Text style={styles.walletSubText} numberOfLines={1}>
                      {wallet.currencyCode}
                      {wallet.isArchived ? ' · Archived' : ' · Active'}
                    </Text>
                    <Text style={styles.walletBalance} numberOfLines={1}>
                      {displayMoney(wallet.balanceMinor, wallet.currencyCode)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <NewWalletSheet
        visible={newWalletOpen}
        name={wName}
        type={wType}
        currency={wCurrency}
        opening={wOpening}
        error={wError}
        saving={wSaving}
        onChangeName={setWName}
        onChangeType={setWType}
        onChangeCurrency={setWCurrency}
        onChangeOpening={setWOpening}
        onClose={() => setNewWalletOpen(false)}
        onSave={() => void handleCreateWallet()}
      />
    </>
  );
}
