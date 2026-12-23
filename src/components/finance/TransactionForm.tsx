import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatMinorToMoney } from '../../logic/finance/moneyMath';
import {
  localDateLabel,
  transactionRequest,
  type FinanceDraft,
  type TransactionRequest,
} from '../../logic/finance/useFinance';
import { type Styles, type Finance, Choices, Field } from './FinanceControls';

const TRANSACTION_TYPES = [
  { id: 'expense', name: 'Expense' },
  { id: 'income', name: 'Income' },
  { id: 'transfer', name: 'Transfer' },
] as const;

export function TransactionForm({
  styles,
  finance,
}: {
  styles: Styles;
  finance: Finance;
}) {
  const [draft, setDraft] = useState<FinanceDraft>({
    kind: 'expense',
    wallet: finance.wallets[0]?.id ?? '',
    destination: '',
    category: '',
    envelope: '',
    amount: '',
    date: localDateLabel(),
    memo: '',
  });
  const request = useRef<TransactionRequest | null>(null);
  const wallet = finance.wallets.find((item) => item.id === draft.wallet);
  const destinations = finance.wallets.filter(
    (item) =>
      item.id !== draft.wallet && item.currencyCode === wallet?.currencyCode
  );
  const categories = finance.categories.filter(
    (item) => item.kind === draft.kind
  );
  const envelopes = finance.envelopes.filter(
    (item) => item.currencyCode === wallet?.currencyCode
  );

  function update(change: Partial<FinanceDraft>) {
    finance.clearOverspend();
    setDraft((value) => ({ ...value, ...change }));
  }

  if (finance.pendingOverspend) {
    const overspend = finance.pendingOverspend;
    const amountMinor = overspend.requestedMinor;
    const projectedWalletMinor = wallet
      ? wallet.balanceMinor - amountMinor
      : 0;

    return (
      <View style={styles.form}>
        <Text style={styles.subHeaderText}>
          {wallet?.name ?? 'Wallet'} · {draft.date}
        </Text>

        <View style={styles.reviewCard}>
          <Text style={styles.reviewAmount}>
            {formatMinorToMoney(amountMinor, overspend.currencyCode)}
          </Text>

          <View style={styles.reviewRow}>
            <Text style={styles.reviewRowLabel}>Budget envelope</Text>
            <Text style={styles.reviewRowValue}>{overspend.envelopeName}</Text>
          </View>

          {wallet ? (
            <View style={styles.reviewRow}>
              <Text style={styles.reviewRowLabel}>Wallet after posting</Text>
              <Text style={styles.reviewRowValue}>
                {formatMinorToMoney(
                  projectedWalletMinor,
                  overspend.currencyCode
                )}
              </Text>
            </View>
          ) : null}
        </View>

        <View accessibilityRole="alert" style={styles.overspendBanner}>
          <Text style={styles.overspendBannerTitle}>
            {formatMinorToMoney(
              overspend.shortfallMinor,
              overspend.currencyCode
            )}{' '}
            over budget
          </Text>
          <Text style={styles.overspendBannerBody}>
            {overspend.envelopeName} has{' '}
            {formatMinorToMoney(
              overspend.currentAvailableMinor,
              overspend.currencyCode
            )}{' '}
            left. This expense will leave the envelope at{' '}
            {formatMinorToMoney(
              overspend.projectedAvailableMinor,
              overspend.currencyCode
            )}
            .
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: finance.busy }}
          disabled={finance.busy}
          onPress={() => {
            request.current = transactionRequest(draft, request.current);
            void finance.saveTransaction(draft, request.current, true);
          }}
          style={({ pressed }) => [
            styles.ctaButton,
            pressed && styles.pressed,
            finance.busy && styles.disabled,
          ]}
        >
          <Text style={styles.ctaButtonLabel}>Post expense anyway</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={finance.busy}
          onPress={finance.clearOverspend}
          style={({ pressed }) => [
            styles.secondaryFullButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.secondaryFullLabel}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.form}>
      <Text style={styles.subHeaderText}>{draft.date}</Text>

      <Choices
        styles={styles}
        label="Type"
        items={TRANSACTION_TYPES}
        selected={draft.kind}
        onChange={(kind) =>
          update({ kind, destination: '', category: '', envelope: '' })
        }
        disabled={finance.busy}
      />

      <Field
        styles={styles}
        label={wallet ? `Amount (${wallet.currencyCode})` : 'Amount'}
        value={draft.amount}
        onChangeText={(amount) => update({ amount })}
        placeholder="0.00"
        keyboardType="decimal-pad"
        maxLength={22}
        editable={!finance.busy}
      />

      <Choices
        styles={styles}
        label={draft.kind === 'transfer' ? 'Source wallet' : 'Account'}
        items={finance.wallets}
        selected={draft.wallet}
        onChange={(selected) =>
          update({ wallet: selected, destination: '', envelope: '' })
        }
        disabled={finance.busy}
      />

      {finance.wallets.length === 0 ? (
        <Text style={styles.muted}>Add a wallet from Budget first.</Text>
      ) : null}

      {draft.kind === 'transfer' ? (
        wallet && destinations.length > 0 ? (
          <Choices
            styles={styles}
            label="Destination wallet"
            items={destinations}
            selected={draft.destination}
            onChange={(destination) => update({ destination })}
            disabled={finance.busy}
          />
        ) : wallet ? (
          <Text style={styles.muted}>
            Add another wallet in {wallet.currencyCode} to transfer money.
          </Text>
        ) : null
      ) : categories.length > 0 ? (
        <Choices
          styles={styles}
          label="Category"
          items={categories}
          selected={draft.category}
          onChange={(category) => update({ category })}
          disabled={finance.busy}
        />
      ) : (
        <Text style={styles.muted}>
          Add a category for {draft.kind} from Budget first.
        </Text>
      )}

      {draft.kind === 'expense' && wallet && envelopes.length > 0 ? (
        <Choices
          styles={styles}
          label="Budget envelope"
          items={[{ id: '', name: 'None' }, ...envelopes]}
          selected={draft.envelope}
          onChange={(envelope) => update({ envelope })}
          disabled={finance.busy}
        />
      ) : null}

      <Field
        styles={styles}
        label="Date (YYYY-MM-DD)"
        value={draft.date}
        onChangeText={(date) => update({ date })}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        editable={!finance.busy}
      />

      <Field
        styles={styles}
        label="Note (optional)"
        value={draft.memo}
        onChangeText={(memo) => update({ memo })}
        placeholder="e.g., Market supplies"
        maxLength={240}
        editable={!finance.busy}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityState={{
          disabled:
            finance.busy ||
            !!finance.loadError ||
            !draft.wallet ||
            !(draft.kind === 'transfer' ? draft.destination : draft.category),
        }}
        disabled={
          finance.busy ||
          !!finance.loadError ||
          !draft.wallet ||
          !(draft.kind === 'transfer' ? draft.destination : draft.category)
        }
        onPress={() => {
          request.current = transactionRequest(draft, request.current);
          void finance.saveTransaction(draft, request.current, false);
        }}
        style={({ pressed }) => [
          styles.ctaButton,
          pressed && styles.pressed,
          (finance.busy ||
            !!finance.loadError ||
            !draft.wallet ||
            !(draft.kind === 'transfer'
              ? draft.destination
              : draft.category)) &&
            styles.disabled,
        ]}
      >
        <Text style={styles.ctaButtonLabel}>
          {draft.kind === 'expense' ? 'Review expense' : 'Save transaction'}
        </Text>
      </Pressable>
    </View>
  );
}
