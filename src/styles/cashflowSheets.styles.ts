import { StyleSheet } from 'react-native';
import { scaleFontSize, type ThemeColors } from './theme';

export function getCashflowSheetStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (v: number) => scaleFontSize(v, largeText);
  const softBg = isDark ? '#211932' : '#EFE8FA';
  const inputBg = palette.surfaceSoft;
  const chipActiveBg = isDark ? palette.primary : palette.heroBg;
  const incomeText = isDark ? '#4ADE80' : '#15803D';
  const incomeBg = isDark ? '#122B1E' : '#ECFDF3';
  const expenseText = isDark ? '#FB7185' : '#BE123C';
  const expenseBg = isDark ? '#351420' : '#FFF1F2';

  return StyleSheet.create({
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(13, 9, 22, 0.56)',
      justifyContent: 'flex-end',
    },
    modalCard: {
      backgroundColor: palette.surface,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: palette.border,
      maxHeight: '92%',
      paddingBottom: 14,
      overflow: 'hidden',
    },
    sheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: palette.border,
      alignSelf: 'center',
      marginTop: 10,
      marginBottom: 4,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.border,
      gap: 12,
    },
    modalTitle: {
      color: palette.text,
      fontSize: size(18),
      fontWeight: '800',
      letterSpacing: -0.3,
      flex: 1,
    },
    modalCloseBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: inputBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalBody: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 20,
      gap: 14,
    },
    previewHeroAmountIncome: {
      color: incomeText,
      fontSize: size(32),
      fontWeight: '800',
      letterSpacing: -0.8,
      fontVariant: ['tabular-nums'],
    },
    previewHeroAmountExpense: {
      color: expenseText,
      fontSize: size(32),
      fontWeight: '800',
      letterSpacing: -0.8,
      fontVariant: ['tabular-nums'],
    },
    detailGroup: {
      backgroundColor: inputBg,
      borderRadius: 16,
      overflow: 'hidden',
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 13,
      gap: 12,
    },
    detailDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    detailLabel: {
      color: palette.muted,
      fontSize: size(13),
      fontWeight: '500',
    },
    detailValue: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '600',
      flexShrink: 1,
      textAlign: 'right',
    },
    amountHeroBox: {
      paddingTop: 4,
      paddingBottom: 14,
      alignItems: 'center',
      gap: 10,
    },
    amountHeroRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      width: '100%',
    },
    amountHeroSymbol: {
      color: palette.muted,
      fontSize: size(30),
      fontWeight: '700',
    },
    amountHeroInput: {
      color: palette.text,
      fontSize: size(42),
      fontWeight: '800',
      letterSpacing: -1.2,
      fontVariant: ['tabular-nums'],
      minWidth: 130,
      textAlign: 'center',
      paddingVertical: 0,
    },
    amountHeroIncome: {
      color: incomeText,
    },
    amountHeroExpense: {
      color: expenseText,
    },
    currencyRow: {
      flexDirection: 'row',
      backgroundColor: inputBg,
      borderRadius: 999,
      padding: 3,
      gap: 2,
    },
    currencyPill: {
      paddingHorizontal: 14,
      paddingVertical: 5,
      borderRadius: 999,
    },
    currencyPillActive: {
      backgroundColor: chipActiveBg,
    },
    currencyPillText: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '600',
    },
    currencyPillTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    fieldGroup: { gap: 6 },
    fieldLabel: {
      color: palette.text,
      fontSize: size(13),
      fontWeight: '600',
    },
    input: {
      minHeight: 46,
      borderRadius: 12,
      backgroundColor: inputBg,
      paddingHorizontal: 14,
      color: palette.text,
      fontSize: size(15),
    },
    multilineInput: {
      minHeight: 76,
      borderRadius: 12,
      backgroundColor: inputBg,
      paddingHorizontal: 14,
      paddingVertical: 10,
      color: palette.text,
      fontSize: size(14),
      textAlignVertical: 'top',
    },
    quickChipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    catChip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: softBg,
    },
    catChipActive: {
      backgroundColor: chipActiveBg,
    },
    catChipText: {
      color: isDark ? '#C9B8E8' : '#53466B',
      fontSize: size(13),
      fontWeight: '600',
    },
    catChipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    envelopeSplitBox: {
      borderRadius: 16,
      backgroundColor: inputBg,
      padding: 14,
      gap: 10,
    },
    envelopeSplitRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    envelopeDot: { width: 9, height: 9, borderRadius: 5 },
    envelopeSplitName: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '600',
      flex: 1,
    },
    envelopeSplitInput: {
      width: 108,
      height: 38,
      borderRadius: 10,
      backgroundColor: palette.surface,
      paddingHorizontal: 10,
      color: palette.text,
      fontSize: size(14),
      fontWeight: '700',
      textAlign: 'right',
      fontVariant: ['tabular-nums'],
    },
    extraMoneyPill: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: incomeBg,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 9,
      gap: 8,
    },
    extraMoneyLabel: {
      color: incomeText,
      fontSize: size(12),
      fontWeight: '600',
      flex: 1,
    },
    extraMoneyValue: {
      color: incomeText,
      fontSize: size(14),
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    modalFooter: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8,
      borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border,
    },
    footerBtnSecondary: {
      flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: softBg,
      alignItems: 'center', justifyContent: 'center',
    },
    footerBtnSecondaryText: { color: palette.text, fontSize: size(14), fontWeight: '600' },
    footerBtnDanger: {
      minHeight: 42, borderRadius: 12, backgroundColor: expenseBg,
      alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14,
    },
    footerBtnDangerText: { color: expenseText, fontSize: size(14), fontWeight: '600' },
    footerBtnPrimary: {
      flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: palette.primary,
      alignItems: 'center', justifyContent: 'center',
    },
    footerBtnPrimaryText: { color: palette.primaryText, fontSize: size(14), fontWeight: '700' },
  });
}
