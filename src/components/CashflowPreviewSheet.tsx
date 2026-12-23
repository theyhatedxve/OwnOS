import { Modal, Pressable, Text, View } from 'react-native';

import { EXTRA_MONEY_ENVELOPE_NAME } from '../logic/finance/cashflowRepository';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import type { useCashflow } from '../logic/finance/useCashflow';
import type { getCashflowStyles } from '../styles/cashflow.styles';
import { AppIcon } from './AppIcon';

type CashflowVM = ReturnType<typeof useCashflow>;
type CashflowStyles = ReturnType<typeof getCashflowStyles>;

function formatIsoDate(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export type CashflowPreviewSheetProps = {
  isIncome: boolean;
  vm: CashflowVM;
  styles: CashflowStyles;
  mutedColor: string;
};

export function CashflowPreviewSheet({
  isIncome,
  vm,
  styles,
  mutedColor,
}: CashflowPreviewSheetProps) {
  const rec = vm.previewRecord;
  const signPrefix = isIncome ? '+' : '-';

  return (
    <Modal
      visible={rec !== null}
      transparent
      animationType="slide"
      onRequestClose={() => vm.setPreviewRecord(null)}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <View style={styles.sheetHandle} />

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={1}>
              {rec?.source}
            </Text>
            <Pressable
              accessibilityRole="button"
              hitSlop={6}
              onPress={() => vm.setPreviewRecord(null)}
              style={styles.modalCloseBtn}
            >
              <AppIcon name="x" size={17} color={mutedColor} />
            </Pressable>
          </View>

          {rec ? (
            <View style={styles.modalBody}>
              <Text
                style={
                  isIncome
                    ? styles.previewHeroAmountIncome
                    : styles.previewHeroAmountExpense
                }
              >
                {signPrefix}{' '}
                {formatMinorToMoney(rec.amountMinor, rec.currencyCode)}
              </Text>

              <View style={styles.detailGroup}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>
                    {formatIsoDate(rec.occurredAt)}
                  </Text>
                </View>
                <View style={[styles.detailRow, styles.detailDivider]}>
                  <Text style={styles.detailLabel}>Category</Text>
                  <Text style={styles.detailValue}>{rec.categoryName}</Text>
                </View>
                <View style={[styles.detailRow, styles.detailDivider]}>
                  <Text style={styles.detailLabel}>
                    {isIncome ? 'Source' : 'Envelope'}
                  </Text>
                  <Text style={styles.detailValue}>
                    {isIncome
                      ? rec.source
                      : rec.envelopeName || EXTRA_MONEY_ENVELOPE_NAME}
                  </Text>
                </View>
                {rec.notes ? (
                  <View style={[styles.detailRow, styles.detailDivider]}>
                    <Text style={styles.detailLabel}>Notes</Text>
                    <Text style={styles.detailValue}>{rec.notes}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          <View style={styles.modalFooter}>
            {rec ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => vm.confirmDelete(rec)}
                style={({ pressed }) => [
                  styles.footerBtnDanger,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.footerBtnDangerText}>Delete</Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => vm.setPreviewRecord(null)}
              style={({ pressed }) => [
                styles.footerBtnSecondary,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.footerBtnSecondaryText}>Close</Text>
            </Pressable>
            {rec ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => vm.openEditModal(rec)}
                style={({ pressed }) => [
                  styles.footerBtnPrimary,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.footerBtnPrimaryText}>Edit</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
