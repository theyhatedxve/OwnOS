import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  useInventory,
  type ManualStockAction,
} from '../logic/medicine/useInventory';
import { getMedicineStyles } from '../styles/medicine.styles';

type Styles = ReturnType<typeof getMedicineStyles>;

const STOCK_ACTIONS: { id: ManualStockAction; name: string }[] = [
  { id: 'restock', name: 'Restock (+)' },
  { id: 'discarded', name: 'Discard (-)' },
  { id: 'correction', name: 'Adjust (+/-)' },
];

function Button({
  styles,
  title,
  onPress,
  disabled = false,
  primary = false,
}: {
  styles: Styles;
  title: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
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
      <Text style={styles.actionLabel}>{title}</Text>
    </Pressable>
  );
}

function Field({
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

function Choices<T extends string>({
  styles,
  label,
  items,
  value,
  onChange,
  disabled,
}: {
  styles: Styles;
  label: string;
  items: readonly { id: T; name: string }[];
  value: T | '';
  onChange: (id: T) => void;
  disabled: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {items.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: value === item.id, disabled }}
            disabled={disabled}
            onPress={() => onChange(item.id)}
            style={[
              styles.choice,
              value === item.id && styles.selected,
              disabled && styles.disabled,
            ]}
          >
            <Text style={styles.actionLabel}>{item.name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function MedicineInventoryScreen() {
  const { status } = useAuth();
  return status === 'unlocked' ? <UnlockedMedicineInventoryScreen /> : null;
}

function UnlockedMedicineInventoryScreen() {
  const inv = useInventory();
  const { palette, preferences } = usePreferences();
  const styles = getMedicineStyles(palette, preferences.largeText);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/medicine');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Button
          styles={styles}
          title="Back"
          onPress={goBack}
          disabled={inv.busy}
        />
        <Text accessibilityRole="header" style={styles.title}>
          Inventory & refills
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={styles.muted}>
          Stock decreases only when you confirm a dose as Taken or log a manual adjustment.
        </Text>

        {inv.busy ? (
          <ActivityIndicator
            accessibilityLabel="Updating inventory"
            color={palette.primary}
          />
        ) : null}

        {inv.error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {inv.error}
          </Text>
        ) : null}

        {inv.message ? (
          <Text accessibilityLiveRegion="polite" style={styles.muted}>
            {inv.message}
          </Text>
        ) : null}

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionHeading}>
            Current stock
          </Text>
          {inv.items.length === 0 ? (
            <Text style={styles.muted}>Add a medication first.</Text>
          ) : (
            <View style={styles.group}>
              {inv.items.map((item, index) => (
                <View
                  key={item.medicationId}
                  style={[styles.row, index > 0 && styles.dividedRow]}
                >
                  <View style={styles.rowTop}>
                    <Text style={styles.rowTitle}>{item.displayName}</Text>
                    <Text style={styles.label}>{item.stockUnits} units</Text>
                  </View>
                  <Text style={styles.muted}>
                    {item.thresholdUnits !== null
                      ? `Refill alert at ${item.thresholdUnits} units (${item.refillEnabled ? 'On' : 'Off'})`
                      : 'No refill threshold set'}
                  </Text>
                  {item.isLow ? (
                    <Text accessibilityRole="alert" style={styles.warningText}>
                      Refill low · Stock at or below threshold
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>

        {inv.items.length > 0 ? (
          <>
            <View style={styles.form}>
              <Text accessibilityRole="header" style={styles.sectionHeading}>
                Update stock
              </Text>
              <Choices
                styles={styles}
                label="Medication"
                items={inv.items.map((item) => ({
                  id: item.medicationId,
                  name: item.displayName,
                }))}
                value={inv.selectedMedId}
                onChange={inv.setSelectedMedId}
                disabled={inv.busy}
              />
              <Choices
                styles={styles}
                label="Movement type"
                items={STOCK_ACTIONS}
                value={inv.movementType}
                onChange={inv.setMovementType}
                disabled={inv.busy}
              />
              <Field
                styles={styles}
                label="Units"
                value={inv.unitsText}
                onChangeText={inv.setUnitsText}
                keyboardType="numbers-and-punctuation"
                maxLength={6}
                editable={!inv.busy}
              />
              <Field
                styles={styles}
                label="Note (optional)"
                value={inv.note}
                onChangeText={inv.setNote}
                maxLength={160}
                editable={!inv.busy}
              />
              <Button
                styles={styles}
                title="Save stock movement"
                primary
                disabled={inv.busy || !inv.selectedMedId}
                onPress={() => {
                  void inv.submitStockMovement();
                }}
              />
            </View>

            <View style={styles.form}>
              <Text accessibilityRole="header" style={styles.sectionHeading}>
                Refill threshold
              </Text>
              <Field
                styles={styles}
                label="Alert when stock is at or below (units)"
                value={inv.thresholdText}
                onChangeText={inv.setThresholdText}
                keyboardType="number-pad"
                maxLength={6}
                editable={!inv.busy}
              />
              <Choices
                styles={styles}
                label="Refill alert"
                items={[
                  { id: 'on', name: 'Enabled' },
                  { id: 'off', name: 'Disabled' },
                ]}
                value={inv.refillEnabled}
                onChange={inv.setRefillEnabled}
                disabled={inv.busy}
              />
              <Button
                styles={styles}
                title="Save refill threshold"
                primary
                disabled={inv.busy || !inv.selectedMedId}
                onPress={() => {
                  void inv.submitRefillRule();
                }}
              />
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
