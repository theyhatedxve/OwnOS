import { StyleSheet } from 'react-native';
import { scaleFontSize, type ThemeColors } from './theme';

export function getVaultDialogStyles(
  palette: ThemeColors,
  largeText: boolean,
  isDark = false
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const dangerSoft = isDark ? '#3B1822' : '#FEECEC';
  const chipActiveBg = isDark ? '#332154' : '#E8D9FB';

  return StyleSheet.create({
    confirmOverlay: {
      flex: 1,
      backgroundColor: 'rgba(13, 9, 22, 0.6)',
      justifyContent: 'center',
      paddingHorizontal: 26,
    },
    confirmCard: {
      backgroundColor: palette.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: palette.border,
      paddingHorizontal: 22,
      paddingTop: 24,
      paddingBottom: 18,
      alignItems: 'center',
      gap: 10,
    },
    confirmIconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: dangerSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    confirmTitle: {
      color: palette.text,
      fontSize: size(18),
      fontWeight: '800',
      letterSpacing: -0.3,
      textAlign: 'center',
    },
    confirmBody: {
      color: palette.muted,
      fontSize: size(14),
      lineHeight: size(20),
      textAlign: 'center',
      marginBottom: 6,
    },
    confirmActions: {
      flexDirection: 'row',
      gap: 10,
      width: '100%',
    },
    confirmCancelBtn: {
      flex: 1,
      minHeight: 46,
      borderRadius: 12,
      backgroundColor: isDark ? '#211932' : '#F2ECF9',
      alignItems: 'center',
      justifyContent: 'center',
    },
    confirmCancelText: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '600',
    },
    confirmDeleteBtn: {
      flex: 1,
      minHeight: 46,
      borderRadius: 12,
      backgroundColor: palette.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    confirmDeleteText: {
      color: '#FFFFFF',
      fontSize: size(14),
      fontWeight: '700',
    },
    folderOptionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderRadius: 12,
      gap: 10,
    },
    folderOptionRowActive: {
      backgroundColor: chipActiveBg,
    },
    folderOptionLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    folderOptionLabel: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '500',
    },
    folderOptionLabelActive: {
      color: palette.primary,
      fontWeight: '700',
    },
  });
}
