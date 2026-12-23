import { StyleSheet } from 'react-native';
import { getCashflowSheetStyles } from './cashflowSheets.styles';
import { scaleFontSize, type ThemeColors } from './theme';

export function getCashflowStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (v: number) => scaleFontSize(v, largeText);
  const chipIdleBg = palette.surfaceSoft;
  const chipActiveBg = isDark ? palette.primary : palette.heroBg;
  const searchBg = palette.surfaceSoft;
  const incomeText = isDark ? '#4ADE80' : '#15803D';
  const expenseText = isDark ? '#FB7185' : '#BE123C';
  const expenseBg = isDark ? '#351420' : '#FFF1F2';

  const core = StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: palette.background,
    },
    topNav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingBottom: 6,
      gap: 12,
    },
    navLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
    },
    backBtn: {
      width: 36,
      height: 36,
      marginLeft: -8,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: isDark ? palette.heroText : palette.heroBg,
      fontSize: size(18),
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    addCircleBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: palette.primary,
      shadowOpacity: isDark ? 0.35 : 0.24,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 4,
    },
    scrollContent: {
      paddingHorizontal: 18,
      paddingTop: 10,
      paddingBottom: 40,
      gap: 18,
    },

    // Open-Canvas Balance Hero
    heroBlock: {
      gap: 3,
      paddingHorizontal: 2,
    },
    heroLabel: {
      color: palette.muted,
      fontSize: size(13),
      fontWeight: '500',
    },
    heroAmountIncome: {
      color: incomeText,
      fontSize: size(38),
      fontWeight: '800',
      letterSpacing: -1.2,
      fontVariant: ['tabular-nums'],
    },
    heroAmountExpense: {
      color: isDark ? palette.heroText : palette.heroBg,
      fontSize: size(38),
      fontWeight: '800',
      letterSpacing: -1.2,
      fontVariant: ['tabular-nums'],
    },
    heroMeta: {
      color: palette.muted,
      fontSize: size(13),
      fontWeight: '500',
      fontVariant: ['tabular-nums'],
    },

    // Search & Filter Pills
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: searchBg,
      borderRadius: 14,
      paddingHorizontal: 13,
      minHeight: 44,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      color: palette.text,
      fontSize: size(15),
      paddingVertical: 8,
    },
    filterScroll: {
      gap: 8,
      paddingVertical: 2,
    },
    filterChip: {
      minHeight: 34,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: chipIdleBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterChipActive: {
      backgroundColor: chipActiveBg,
    },
    filterChipText: {
      color: palette.muted,
      fontSize: size(13),
      fontWeight: '600',
    },
    filterChipTextActive: {
      color: isDark ? palette.primaryText : '#FFFFFF',
      fontWeight: '700',
    },

    // Chart Card
    chartCard: {
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 20,
      padding: 16,
      gap: 12,
    },
    chartHeader: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
    },
    chartTitle: {
      color: palette.text,
      fontSize: size(15),
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    chartSub: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '500',
    },

    // Grouped Records List
    sectionBlock: { gap: 8 },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      paddingHorizontal: 4,
    },
    sectionHeading: {
      color: palette.text,
      fontSize: size(15),
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    sectionCount: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '500',
      fontVariant: ['tabular-nums'],
    },
    listCard: {
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 20,
      overflow: 'hidden',
    },
    recordRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 13,
      gap: 12,
    },
    recordDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
      marginLeft: 16,
    },
    recordLeft: { flex: 1, gap: 2 },
    recordSource: {
      color: palette.text,
      fontSize: size(15),
      fontWeight: '600',
      letterSpacing: -0.1,
    },
    recordMeta: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '500',
      fontVariant: ['tabular-nums'],
    },
    recordNotes: {
      color: palette.muted,
      fontSize: size(12),
    },
    amountIncome: {
      color: incomeText,
      fontSize: size(15),
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    amountExpense: {
      color: expenseText,
      fontSize: size(15),
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    emptyBox: {
      paddingVertical: 32,
      paddingHorizontal: 20,
      alignItems: 'center',
      gap: 8,
    },
    emptyTitle: {
      color: palette.text,
      fontSize: size(15),
      fontWeight: '700',
    },
    emptyBody: {
      color: palette.muted,
      fontSize: size(13),
      textAlign: 'center',
      lineHeight: size(19),
    },
    errorBanner: {
      backgroundColor: expenseBg,
      borderRadius: 12,
      padding: 12,
    },
    errorText: {
      color: expenseText,
      fontSize: size(13),
      fontWeight: '600',
    },
    pressed: { opacity: 0.65 },
  });

  return {
    ...core,
    ...getCashflowSheetStyles(palette, isDark, largeText),
  };
}
