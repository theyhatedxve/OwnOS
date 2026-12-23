import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePreferences } from '../context/PreferencesContext';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { formatShortDue } from '../logic/mascot/mascotMatch';
import type { ActionDraft } from '../logic/mascot/mascotTypes';
import { getMascotStyles } from '../styles/mascot.styles';
import { AppIcon, type AppIconName } from './AppIcon';

function getDraftIcon(kind: ActionDraft['kind']): AppIconName {
  switch (kind) {
    case 'log_expense':
      return 'trending-down';
    case 'log_income':
      return 'trending-up';
    case 'transfer_wallet':
    case 'add_budget':
      return 'budget';
    case 'add_note':
      return 'notes';
    case 'remind_task':
      return 'clock';
    case 'log_dose':
    case 'add_medicine':
      return 'medicine';
    case 'add_vault_item':
      return 'vault';
  }
}

type MascotDraftCardProps = {
  draft: ActionDraft;
  status: 'pending' | 'confirmed' | 'cancelled' | 'failed';
  errorText?: string;
  disabled: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

function getDraftRows(draft: ActionDraft): { label: string; value: string }[] {
  switch (draft.kind) {
    case 'log_expense':
    case 'log_income':
      return [
        {
          label: 'Amount',
          value: formatMinorToMoney(draft.amountMinor, draft.currencyCode),
        },
        { label: 'Wallet', value: draft.accountName },
        { label: 'Category', value: draft.categoryName },
        { label: 'Memo', value: draft.memo },
      ];
    case 'transfer_wallet':
      return [
        {
          label: 'Amount',
          value: formatMinorToMoney(draft.amountMinor, draft.currencyCode),
        },
        { label: 'From', value: draft.fromAccountName },
        { label: 'To', value: draft.toAccountName },
      ];
    case 'add_budget':
      return [
        { label: 'Envelope', value: draft.name },
        {
          label: 'Amount',
          value: formatMinorToMoney(draft.amountMinor, draft.currencyCode),
        },
      ];
    case 'add_note':
      return [
        { label: 'Title', value: draft.noteTitle },
        { label: 'Body', value: draft.body },
      ];
    case 'remind_task':
      return [
        { label: 'Task', value: draft.taskTitle },
        { label: 'Due', value: formatShortDue(draft.dueAt) },
        { label: 'Reminder', value: draft.reminderEnabled ? 'On' : 'Off' },
      ];
    case 'log_dose':
      return [
        { label: 'Medicine', value: draft.medicationName },
        { label: 'Dose', value: draft.doseLabel },
        { label: 'Status', value: draft.action },
      ];
    case 'add_medicine':
      return [
        { label: 'Medicine', value: draft.displayName },
        { label: 'Schedule', value: `Daily at ${draft.timeHHMM}` },
        { label: 'Initial stock', value: `${draft.stockUnits} units` },
      ];
    case 'add_vault_item':
      return [
        { label: 'Title', value: draft.entryTitle },
        ...(draft.username ? [{ label: 'Username', value: draft.username }] : []),
        { label: 'Secret', value: '•••••• (encrypted)' },
      ];
  }
}

export function MascotDraftCard({
  draft,
  status,
  errorText,
  disabled,
  onConfirm,
  onCancel,
}: MascotDraftCardProps) {
  const { palette, preferences } = usePreferences();
  const insets = useSafeAreaInsets();
  const styles = getMascotStyles(palette, preferences.largeText, insets.bottom);
  const rows = getDraftRows(draft);

  return (
    <View style={styles.draftCard}>
      <View style={styles.draftHeader}>
        <AppIcon name={getDraftIcon(draft.kind)} size={16} color={palette.primary} />
        <Text style={styles.draftTitle}>{draft.title}</Text>
      </View>
      {rows.map((row) => (
        <View key={row.label} style={styles.draftRow}>
          <Text style={styles.draftLabel}>{row.label}</Text>
          <Text style={styles.draftValue}>{row.value}</Text>
        </View>
      ))}

      {status === 'pending' ? (
        <View style={styles.draftActions}>
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={onCancel}
            style={[styles.draftBtn, styles.draftBtnSecondary]}
          >
            <Text style={styles.draftBtnSecondaryText}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={onConfirm}
            style={[
              styles.draftBtn,
              styles.draftBtnPrimary,
              disabled && { opacity: 0.5 },
            ]}
          >
            <Text style={styles.draftBtnPrimaryText}>Confirm</Text>
          </Pressable>
        </View>
      ) : (
        <Text
          style={[
            styles.draftStatus,
            {
              color:
                status === 'confirmed'
                  ? palette.success
                  : status === 'failed'
                    ? palette.danger
                    : palette.muted,
            },
          ]}
        >
          {status === 'confirmed'
            ? 'Saved'
            : status === 'cancelled'
              ? 'Cancelled'
              : errorText ?? 'Could not save'}
        </Text>
      )}
    </View>
  );
}
