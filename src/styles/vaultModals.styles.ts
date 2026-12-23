import { StyleSheet } from 'react-native';
import { getVaultDialogStyles } from './vaultDialogs.styles';
import { scaleFontSize, type ThemeColors } from './theme';

export function getVaultModalStyles(
  palette: ThemeColors,
  largeText: boolean,
  isDark = false
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const insetBg = isDark ? '#1A1328' : '#F4F0FA';
  const chipActiveBg = isDark ? '#3B285E' : '#2B0D4F';
  const chipIdleBg = isDark ? '#211932' : '#EFE8FA';

  const core = StyleSheet.create({
    modalOverlay: {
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
      maxHeight: '90%',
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
    modalTitleWrap: { flex: 1, gap: 2 },
    modalTitle: {
      color: palette.text,
      fontSize: size(18),
      fontWeight: '800',
      letterSpacing: -0.3,
    },
    modalSubtitle: {
      color: palette.muted,
      fontSize: size(13),
    },
    modalCloseCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: insetBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalBody: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 20,
      gap: 14,
    },
    detailGroup: {
      backgroundColor: insetBg,
      borderRadius: 16,
      overflow: 'hidden',
    },
    detailRow: {
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 3,
    },
    detailRowInline: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    detailDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    detailLabel: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '500',
    },
    detailValue: {
      color: palette.text,
      fontSize: size(15),
      fontWeight: '600',
    },
    secretValue: {
      color: palette.text,
      fontSize: size(15),
      fontWeight: '700',
      letterSpacing: 0.4,
      fontVariant: ['tabular-nums'],
    },
    inlineRevealBtn: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
    },
    inlineRevealText: {
      color: palette.primary,
      fontSize: size(12),
      fontWeight: '700',
    },
    previewProfileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    previewNotesBox: {
      backgroundColor: insetBg,
      borderRadius: 14,
      padding: 14,
    },
    previewNotesText: {
      color: palette.text,
      fontSize: size(14),
      lineHeight: size(20),
    },
    reauthWrap: {
      alignItems: 'center',
      gap: 12,
      paddingVertical: 8,
    },
    reauthIconCircle: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: palette.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    reauthTitle: {
      color: palette.text,
      fontSize: size(17),
      fontWeight: '800',
      letterSpacing: -0.2,
    },
    reauthSubtitle: {
      color: palette.muted,
      fontSize: size(13),
      textAlign: 'center',
    },
    fieldGroup: { gap: 6 },
    fieldLabel: {
      color: palette.text,
      fontSize: size(13),
      fontWeight: '600',
    },
    modalInput: {
      minHeight: 46,
      backgroundColor: insetBg,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      color: palette.text,
      fontSize: size(15),
    },
    modalTextarea: {
      minHeight: 82,
      textAlignVertical: 'top',
    },
    passwordRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: insetBg,
      borderRadius: 12,
      paddingLeft: 14,
      paddingRight: 6,
      minHeight: 46,
      gap: 4,
    },
    passwordInput: {
      flex: 1,
      color: palette.text,
      fontSize: size(15),
      paddingVertical: 8,
    },
    folderFavRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 10,
    },
    folderPickerWrap: { flex: 1, gap: 6 },
    folderChip: {
      height: 38,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: chipIdleBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    folderChipActive: {
      backgroundColor: chipActiveBg,
    },
    favToggleBox: {
      width: 44,
      height: 38,
      borderRadius: 999,
      backgroundColor: chipIdleBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    favToggleBoxActive: {
      backgroundColor: chipActiveBg,
    },
    modalFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    secondaryBtn: {
      flex: 1,
      minHeight: 46,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: chipIdleBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnText: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '600',
    },
    primaryBtn: {
      flex: 1,
      minHeight: 46,
      paddingHorizontal: 18,
      borderRadius: 12,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryBtnText: {
      color: palette.primaryText,
      fontSize: size(14),
      fontWeight: '700',
    },
    dangerRowBtn: {
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    dangerTextLabel: {
      color: palette.danger,
      fontSize: size(14),
      fontWeight: '600',
    },
    smallActionBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

  return {
    ...core,
    ...getVaultDialogStyles(palette, largeText, isDark),
  };
}
