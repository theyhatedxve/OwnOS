import { StyleSheet } from 'react-native';
import { scaleFontSize, type ThemeColors } from './theme';

export function getFolderModalStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const chipIdleBg = isDark ? '#211932' : '#F2ECF9';

  return StyleSheet.create({
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(14, 8, 28, 0.52)',
      justifyContent: 'center',
      paddingHorizontal: 18,
    },
    modalCard: {
      backgroundColor: palette.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.border,
      padding: 20,
      gap: 16,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    modalTitle: {
      fontSize: size(17),
      fontWeight: '700',
      color: palette.text,
      flex: 1,
    },
    modalFieldLabel: {
      fontSize: size(11),
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: palette.muted,
      marginBottom: 6,
    },
    modalInput: {
      height: 46,
      borderRadius: 12,
      backgroundColor: isDark ? '#1A1328' : '#F6F3FB',
      borderWidth: 1,
      borderColor: palette.border,
      paddingHorizontal: 14,
      color: palette.text,
      fontSize: size(15),
    },
    modalFooter: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
    },
    modalBtnCancel: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      backgroundColor: chipIdleBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalBtnCancelText: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '600',
    },
    modalBtnPrimary: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalBtnPrimaryText: {
      color: palette.primaryText,
      fontSize: size(14),
      fontWeight: '700',
    },
    colorGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      justifyContent: 'space-between',
    },
    colorCircle: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    colorCircleSelected: {
      borderWidth: 2.5,
      borderColor: palette.text,
    },
    menuList: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    menuRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 13,
    },
    menuRowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    menuRowText: {
      fontSize: size(15),
      fontWeight: '500',
      color: palette.text,
    },
    menuRowDanger: {
      fontSize: size(15),
      fontWeight: '600',
      color: palette.danger,
    },
  });
}
