import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
import { type AccountType } from '../../logic/finance/financeTypes';
import type { useFinance } from '../../logic/finance/useFinance';
import type { getFinanceStyles } from '../../styles/finance.styles';

export type Styles = ReturnType<typeof getFinanceStyles>;
export type Finance = ReturnType<typeof useFinance>;

export const WALLET_TYPES = [
  { id: 'cash', name: 'Cash' },
  { id: 'bank', name: 'Bank' },
  { id: 'ewallet', name: 'E-wallet' },
  { id: 'other', name: 'Other' },
] satisfies { id: AccountType; name: string }[];

export function Action({
  styles,
  label,
  onPress,
  primary,
  disabled,
}: {
  styles: Styles;
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        primary ? styles.primary : styles.action,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={primary ? styles.primaryLabel : styles.actionLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Choices<T extends string>({
  styles,
  label,
  items,
  selected,
  onChange,
  disabled,
}: {
  styles: Styles;
  label: string;
  items: readonly { id: T; name: string }[];
  selected: T | '';
  onChange: (id: T) => void;
  disabled: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {items.map(({ id, name }) => {
          const active = selected === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ checked: active, disabled }}
              disabled={disabled}
              onPress={() => onChange(id)}
              style={[
                styles.choice,
                active && styles.selected,
                disabled && styles.disabled,
              ]}
            >
              <Text style={active ? styles.selectedLabel : styles.actionLabel}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Field({
  styles,
  label,
  ...props
}: TextInputProps & { styles: Styles; label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={styles.input} {...props} />
    </View>
  );
}
