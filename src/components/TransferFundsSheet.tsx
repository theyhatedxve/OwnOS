import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ArrowUpDown, Wallet } from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { postTransaction } from '../logic/finance/transactionRepository';
import {
  formatMinorToMoney,
  parseMoneyInputToMinor,
} from '../logic/finance/moneyMath';
import { createRecordId } from '../logic/utils/id';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';
import { CashflowPickerMenu, currencySymbol } from './CashflowPickerMenu';

export type TransferWalletItem = {
  id: string;
  name: string;
  currencyCode: string;
  balanceMinor: number;
};

export type TransferFundsSheetProps = {
  visible: boolean;
  wallets: TransferWalletItem[];
  defaultCurrency: string;
  onClose: () => void;
  onSaved: () => void;
};

export function TransferFundsSheet({ visible, wallets, defaultCurrency, onClose, onSaved }: TransferFundsSheetProps) {
  const { palette, isDark, preferences } = usePreferences();
  const [fromId, setFromId] = useState<string>(wallets[0]?.id ?? '');
  const [toId, setToId] = useState<string>(wallets[1]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [fromMenuOpen, setFromMenuOpen] = useState(false);
  const [toMenuOpen, setToMenuOpen] = useState(false);

  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const accent = isDark ? '#60A5FA' : '#2563EB';
  const accentBg = isDark ? '#172554' : '#EFF6FF';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const fromWallet = wallets.find((w) => w.id === fromId) ?? wallets[0];
  const toWallet =
    wallets.find((w) => w.id === toId && w.id !== fromWallet?.id) ??
    wallets.find((w) => w.id !== fromWallet?.id);
  const currency = fromWallet?.currencyCode ?? defaultCurrency;

  const parsedPreview = parseMoneyInputToMinor(amount, true, currency);
  const amountMinor = parsedPreview.ok ? parsedPreview.data : 0;
  const remainingMinor = (fromWallet?.balanceMinor ?? 0) - amountMinor;
  const isOverBalance = amountMinor > 0 && remainingMinor < 0;
  const canTransfer = wallets.length >= 2 && Boolean(fromWallet && toWallet && fromWallet.id !== toWallet.id) && amountMinor > 0 && !saving;

  function resetAndClose() {
    setAmount('');
    setMemo('');
    setError(null);
    onClose();
  }

  function handleSwap() {
    if (!fromWallet || !toWallet) return;
    setFromId(toWallet.id);
    setToId(fromWallet.id);
    setError(null);
  }

  async function handleSubmit(occurredAt: number, requestId: string) {
    if (saving) return;
    if (!fromWallet || !toWallet || fromWallet.id === toWallet.id) {
      setError('Choose two different wallets for transfer.');
      return;
    }
    const parsed = parseMoneyInputToMinor(amount, false, fromWallet.currencyCode);
    if (!parsed.ok || parsed.data <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    setSaving(true);
    setError(null);
    const res = await postTransaction({
      kind: 'transfer',
      accountId: fromWallet.id,
      destinationAccountId: toWallet.id,
      amountMinor: parsed.data,
      occurredAt,
      requestId,
      memo: memo.trim() || undefined,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSaved();
    resetAndClose();
  }

  const fromOptions = wallets.map((w) => ({
    id: w.id, label: w.name, subtitle: formatMinorToMoney(w.balanceMinor, w.currencyCode), badgeText: (w.name || 'W').charAt(0).toUpperCase(),
  }));
  const toOptions = wallets
    .filter((w) => w.id !== fromWallet?.id)
    .map((w) => ({
      id: w.id, label: w.name, subtitle: formatMinorToMoney(w.balanceMinor, w.currencyCode), badgeText: (w.name || 'W').charAt(0).toUpperCase(),
    }));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={resetAndClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { backgroundColor: palette.surface }]}>
          <View style={[styles.handle, { backgroundColor: palette.border }]} />
          <View style={styles.topBar}>
            <Pressable accessibilityRole="button" onPress={resetAndClose} style={[styles.circleBtn, { backgroundColor: softBg }]}>
              <AppIcon name="x" size={18} color={palette.text} />
            </Pressable>
            <View style={[styles.modePill, { backgroundColor: accentBg }]}>
              <Text style={[styles.modeText, { color: accent, fontSize: size(13) }]}>Transfer</Text>
            </View>
            <View style={styles.circleSpacer} />
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {wallets.length < 2 ? (
              <View style={[styles.emptyBox, { backgroundColor: softBg }]}>
                <Wallet size={24} color={accent} strokeWidth={2} />
                <Text style={[styles.emptyTitle, { color: palette.text, fontSize: size(15) }]}>
                  Add another wallet first
                </Text>
                <Text style={[styles.emptySub, { color: palette.muted, fontSize: size(13) }]}>
                  You need at least two active wallets to transfer funds between them.
                </Text>
              </View>
            ) : (
              <>
                {/* Hero Amount */}
                <View style={styles.amountHero}>
                  <Text style={[styles.currencySign, { color: accent, fontSize: size(26) }]}>
                    {currencySymbol(currency)}
                  </Text>
                  <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                    placeholderTextColor={isDark ? '#4B3E66' : '#C9BFE0'}
                    keyboardType="decimal-pad"
                    style={[styles.amountInput, { color: palette.text, fontSize: size(42) }]}
                  />
                </View>
                {fromWallet ? (
                  <Text
                    style={[
                      styles.balanceHint,
                      { color: isOverBalance ? (isDark ? '#FB7185' : '#BE123C') : palette.muted, fontSize: size(12) },
                    ]}
                  >
                    {amountMinor > 0
                      ? `Remaining in ${fromWallet.name}: ${formatMinorToMoney(remainingMinor, currency)}`
                      : `Available in ${fromWallet.name}: ${formatMinorToMoney(fromWallet.balanceMinor, currency)}`}
                  </Text>
                ) : null}

                {/* From → To Route Card */}
                <View style={[styles.routeCard, { backgroundColor: softBg }]}>
                  <Pressable accessibilityRole="button" onPress={() => setFromMenuOpen(true)} style={styles.walletRow}>
                    <View style={[styles.avatar, { backgroundColor: palette.surface }]}>
                      <Text style={[styles.avatarText, { color: accent, fontSize: size(13) }]}>{(fromWallet?.name ?? 'W').charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={styles.walletMeta}>
                      <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(10) }]}>FROM</Text>
                      <Text style={[styles.walletName, { color: palette.text, fontSize: size(15) }]} numberOfLines={1}>{fromWallet?.name ?? 'Select wallet'}</Text>
                    </View>
                    <AppIcon name="chevron-down" size={16} color={palette.muted} />
                  </Pressable>

                  <View style={styles.swapDividerRow}>
                    <View style={[styles.dividerLine, { borderTopColor: palette.border }]} />
                    <Pressable accessibilityRole="button" accessibilityLabel="Swap wallets" onPress={handleSwap} style={[styles.swapBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <ArrowUpDown size={15} color={accent} strokeWidth={2.2} />
                    </Pressable>
                  </View>

                  <Pressable accessibilityRole="button" onPress={() => setToMenuOpen(true)} style={styles.walletRow}>
                    <View style={[styles.avatar, { backgroundColor: palette.surface }]}>
                      <Text style={[styles.avatarText, { color: palette.primary, fontSize: size(13) }]}>
                        {(toWallet?.name ?? 'W').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.walletMeta}>
                      <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(10) }]}>TO</Text>
                      <Text style={[styles.walletName, { color: palette.text, fontSize: size(15) }]} numberOfLines={1}>
                        {toWallet?.name ?? 'Select wallet'}
                      </Text>
                    </View>
                    <AppIcon name="chevron-down" size={16} color={palette.muted} />
                  </Pressable>
                </View>

                {/* Memo Bar */}
                <View style={[styles.memoBar, { backgroundColor: softBg }]}>
                  <AppIcon name="notes" size={17} color={palette.muted} />
                  <TextInput
                    value={memo}
                    onChangeText={setMemo}
                    placeholder="Add a note (optional)"
                    placeholderTextColor={palette.muted}
                    style={[styles.memoInput, { color: palette.text, fontSize: size(14) }]}
                    maxLength={120}
                  />
                </View>
              </>
            )}

            {error ? (
              <View style={[styles.errorBox, { backgroundColor: isDark ? '#351420' : '#FEECEC' }]}>
                <Text style={{ color: isDark ? '#FB7185' : '#BE123C', fontWeight: '600', fontSize: size(12) }}>{error}</Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: palette.border }]}>
            <Pressable onPress={resetAndClose} style={[styles.secondaryBtn, { backgroundColor: softBg }]}>
              <Text style={[styles.secondaryText, { color: palette.text, fontSize: size(14) }]}>Cancel</Text>
            </Pressable>
            <Pressable
              disabled={!canTransfer}
              onPress={() => void handleSubmit(Date.now(), createRecordId())}
              style={[styles.primaryBtn, { backgroundColor: canTransfer ? accent : softBg }]}
            >
              <Text style={[styles.primaryText, { color: canTransfer ? '#FFFFFF' : palette.muted, fontSize: size(14) }]}>
                {saving ? 'Transferring…' : 'Transfer funds'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <CashflowPickerMenu visible={fromMenuOpen} title="Transfer From" options={fromOptions} selectedId={fromWallet?.id ?? ''} accentColor={accent} onSelect={(id) => { setFromId(id); if (id === toId) setToId(wallets.find((w) => w.id !== id)?.id ?? ''); }} onClose={() => setFromMenuOpen(false)} />
      <CashflowPickerMenu visible={toMenuOpen} title="Transfer To" options={toOptions} selectedId={toWallet?.id ?? ''} accentColor={accent} onSelect={setToId} onClose={() => setToMenuOpen(false)} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(19, 10, 34, 0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%' },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, marginTop: 10 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 },
  circleBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  circleSpacer: { width: 38 },
  modePill: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 999 },
  modeText: { fontWeight: '700' },
  body: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 16, gap: 14 },
  emptyBox: { borderRadius: 18, padding: 24, alignItems: 'center', gap: 8 },
  emptyTitle: { fontWeight: '800' },
  emptySub: { textAlign: 'center', lineHeight: 19 },
  amountHero: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 8 },
  currencySign: { fontWeight: '800' },
  amountInput: { minWidth: 110, textAlign: 'center', fontWeight: '800', letterSpacing: -1.2, fontVariant: ['tabular-nums'], paddingVertical: 0 },
  balanceHint: { textAlign: 'center', fontWeight: '600', fontVariant: ['tabular-nums'], marginTop: -8 },
  routeCard: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 6 },
  walletRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '800' },
  walletMeta: { flex: 1, gap: 1 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7 },
  walletName: { fontWeight: '700' },
  swapDividerRow: { flexDirection: 'row', alignItems: 'center', marginLeft: 48 },
  dividerLine: { flex: 1, borderTopWidth: StyleSheet.hairlineWidth },
  swapBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  memoBar: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingHorizontal: 14, minHeight: 46 },
  memoInput: { flex: 1, fontWeight: '500', paddingVertical: 10 },
  errorBox: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth },
  secondaryBtn: { flex: 1, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontWeight: '700' },
  primaryBtn: { flex: 1.4, minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontWeight: '800' },
});
