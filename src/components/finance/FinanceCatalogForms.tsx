import { useState } from 'react';
import { Text, View } from 'react-native';
import { type AccountBalance, type FinanceCategory } from '../../logic/finance/financeCatalog';
import { type AccountType, type CategoryKind } from '../../logic/finance/financeTypes';
import { DEFAULT_CURRENCY_CODE, formatMinorToMoney } from '../../logic/finance/moneyMath';
import { categoryParentOptions } from '../../logic/finance/useFinance';
import {
  type Styles,
  type Finance,
  WALLET_TYPES,
  Action,
  Choices,
  Field,
} from './FinanceControls';

const CATEGORY_TYPES = [
  { id: 'income', name: 'Income' },
  { id: 'expense', name: 'Expense' },
] satisfies { id: CategoryKind; name: string }[];

const ACTIVITY_LABEL = {
  income: 'Income',
  expense: 'Expense',
  transfer: 'Transfer',
  adjustment: 'Adjustment',
};

export function WalletForm({ styles, finance }: { styles: Styles; finance: Finance }) {
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('cash');
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY_CODE);
  const [opening, setOpening] = useState('');
  return (
    <View style={styles.form}>
      <Field
        styles={styles}
        label="Wallet name"
        value={name}
        onChangeText={setName}
        maxLength={120}
        editable={!finance.busy}
      />
      <Choices
        styles={styles}
        label="Wallet type"
        items={WALLET_TYPES}
        selected={type}
        onChange={setType}
        disabled={finance.busy}
      />
      <Field
        styles={styles}
        label="Currency code"
        value={currency}
        onChangeText={setCurrency}
        maxLength={3}
        autoCapitalize="characters"
        autoCorrect={false}
        editable={!finance.busy}
      />
      <Field
        styles={styles}
        label="Opening balance"
        value={opening}
        onChangeText={setOpening}
        keyboardType="numbers-and-punctuation"
        maxLength={22}
        editable={!finance.busy}
      />
      <Action
        styles={styles}
        label="Save wallet"
        primary
        disabled={finance.busy}
        onPress={() => finance.saveWallet(name, type, currency, opening)}
      />
    </View>
  );
}

export function CategoryForm({
  styles,
  finance,
}: {
  styles: Styles;
  finance: Finance;
}) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<CategoryKind>('expense');
  const [parent, setParent] = useState('');
  const parents = finance.categories.filter(
    (category) => category.kind === kind
  );
  return (
    <View style={styles.form}>
      <Field
        styles={styles}
        label="Category name"
        value={name}
        onChangeText={setName}
        maxLength={120}
        editable={!finance.busy}
      />
      <Choices
        styles={styles}
        label="Category type"
        items={CATEGORY_TYPES}
        selected={kind}
        onChange={(value) => {
          setKind(value);
          setParent('');
        }}
        disabled={finance.busy}
      />
      {parents.length > 0 ? (
        <Choices
          styles={styles}
          label="Parent category"
          items={[{ id: '', name: 'None' }, ...parents]}
          selected={parent}
          onChange={setParent}
          disabled={finance.busy}
        />
      ) : null}
      <Action
        styles={styles}
        label="Save category"
        primary
        disabled={finance.busy || !!finance.loadError}
        onPress={() => finance.saveCategory(name, kind, parent || undefined)}
      />
    </View>
  );
}

export function WalletEditForm({
  styles,
  finance,
  wallet,
}: {
  styles: Styles;
  finance: Finance;
  wallet: AccountBalance;
}) {
  const [name, setName] = useState(wallet.name);
  const [archive, setArchive] = useState(
    wallet.isArchived ? 'archived' : 'active'
  );
  return (
    <View style={styles.form}>
      <Field
        styles={styles}
        label="Wallet name"
        value={name}
        onChangeText={setName}
        maxLength={120}
        editable={!finance.busy}
      />
      <Text style={styles.muted}>
        Balance {formatMinorToMoney(wallet.balanceMinor, wallet.currencyCode)} ·{' '}
        {wallet.currencyCode}
      </Text>
      <Choices
        styles={styles}
        label="Wallet status"
        items={[
          { id: 'active', name: 'Active' },
          { id: 'archived', name: 'Archived' },
        ]}
        selected={archive}
        onChange={setArchive}
        disabled={finance.busy}
      />
      <Text style={styles.muted}>
        Archived wallets keep their balance and history. Restore one to use it
        in new transactions.
      </Text>
      <Action
        styles={styles}
        label="Save wallet"
        primary
        disabled={finance.busy}
        onPress={() => {
          void finance.updateWallet(wallet.id, name, archive === 'archived');
        }}
      />
    </View>
  );
}

export function CategoryEditForm({
  styles,
  finance,
  category,
}: {
  styles: Styles;
  finance: Finance;
  category: FinanceCategory;
}) {
  const [name, setName] = useState(category.name);
  const [parent, setParent] = useState(category.parentId ?? '');
  const parents = categoryParentOptions(
    finance.categories,
    category.kind,
    category.id
  );
  return (
    <View style={styles.form}>
      <Field
        styles={styles}
        label="Category name"
        value={name}
        onChangeText={setName}
        maxLength={120}
        editable={!finance.busy}
      />
      <Text style={styles.muted}>{ACTIVITY_LABEL[category.kind]} category</Text>
      <Choices
        styles={styles}
        label="Parent category"
        items={[{ id: '', name: 'None' }, ...parents]}
        selected={parent}
        onChange={setParent}
        disabled={finance.busy}
      />
      <Action
        styles={styles}
        label="Save category"
        primary
        disabled={finance.busy || !!finance.loadError}
        onPress={() => {
          void finance.updateCategory(category.id, name, parent || undefined);
        }}
      />
    </View>
  );
}
