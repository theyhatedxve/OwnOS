import { StyleSheet } from 'react-native';
import {
  radius,
  scaleFontSize,
  spacing,
  typography,
  type ThemeColors,
} from './theme';

export function getNoteModalStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const insetBg = isDark ? '#1A1328' : '#F4F0FA';
  const chipActiveBg = isDark ? '#332154' : '#E8D9FB';

  return StyleSheet.create({
    centerState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xxl,
    },
    emptyCard: {
      backgroundColor: palette.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.border,
      paddingHorizontal: 24,
      paddingVertical: 36,
      alignItems: 'center',
      marginTop: 6,
      gap: 8,
    },
    emptyIconCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: isDark ? '#2B1D47' : '#EFE7FC',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    emptyTitle: {
      fontSize: size(18),
      fontWeight: '700',
      color: palette.text,
      textAlign: 'center',
      letterSpacing: -0.2,
    },
    emptyMessage: {
      fontSize: size(14),
      color: palette.muted,
      textAlign: 'center',
      lineHeight: size(20),
      maxWidth: 250,
    },
    emptyCtaButton: {
      minHeight: 44,
      paddingHorizontal: 22,
      borderRadius: 12,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 10,
    },
    primaryActionLabel: {
      color: palette.primaryText,
      fontSize: size(14),
      fontWeight: '700',
    },
    errorBanner: {
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.danger,
      borderRadius: radius.md,
      padding: spacing.md,
      marginBottom: spacing.md,
    },
    errorBannerText: {
      fontSize: size(typography.small),
      fontWeight: '600',
      color: palette.danger,
    },

    // Bottom Sheet Modals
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
      overflow: 'hidden',
      maxHeight: '80%',
      paddingBottom: 18,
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
      gap: 10,
    },
    modalTitle: {
      fontSize: size(17),
      fontWeight: '800',
      color: palette.text,
      letterSpacing: -0.2,
      flex: 1,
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
      paddingTop: 14,
      paddingBottom: 8,
    },
    modalGroup: {
      backgroundColor: insetBg,
      borderRadius: 16,
      overflow: 'hidden',
    },
    menuActionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    menuActionRowActive: {
      backgroundColor: chipActiveBg,
    },
    menuActionText: {
      fontSize: size(15),
      fontWeight: '500',
      color: palette.text,
      flex: 1,
    },
    menuActionTextDanger: {
      fontSize: size(15),
      fontWeight: '600',
      color: palette.danger,
      flex: 1,
    },
  });
}
