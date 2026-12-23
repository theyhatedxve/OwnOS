import { StyleSheet } from 'react-native';
import { getCalendarDayModalStyles } from './calendarDayModal.styles';
import { getCalendarEditorStyles } from './calendarEditor.styles';
import { getCalendarViewStyles } from './calendarViews.styles';
import { scaleFontSize, type ThemeColors } from './theme';

export function getCalendarStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const chipActiveBg = isDark ? palette.primary : palette.heroBg;
  const searchBg = palette.surfaceSoft;

  const core = StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: palette.background,
    },
    screenContainer: {
      flex: 1,
      paddingHorizontal: 18,
    },

    // Large-Title Mobile Header (Fantastical / Apple Calendar style)
    topHeader: {
      paddingBottom: 12,
      gap: 12,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    headerTitle: {
      fontSize: size(32),
      fontWeight: '800',
      color: isDark ? palette.heroText : palette.heroBg,
      letterSpacing: -0.9,
    },
    headerRightCluster: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    todayPillBtn: {
      minHeight: 36,
      paddingHorizontal: 13,
      borderRadius: 999,
      backgroundColor: searchBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    todayPillText: {
      fontSize: size(13),
      fontWeight: '700',
      color: palette.primary,
    },
    addCircleBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: palette.primary,
      shadowOpacity: isDark ? 0.35 : 0.24,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 4,
    },
    primaryAction: {
      flex: 1,
      minHeight: 46,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryActionPressed: {
      opacity: 0.72,
    },
    primaryActionLabel: {
      color: palette.primaryText,
      fontSize: size(14),
      fontWeight: '700',
    },
    segmentedWrap: {
      flexDirection: 'row',
      backgroundColor: searchBg,
      borderRadius: 12,
      padding: 3,
      gap: 3,
    },
    segmentedBtn: {
      flex: 1,
      paddingVertical: 7,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentedBtnActive: {
      backgroundColor: isDark ? palette.primaryLight : palette.surface,
      shadowColor: '#000',
      shadowOpacity: isDark ? 0.2 : 0.06,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
    },
    segmentedText: {
      fontSize: size(13),
      fontWeight: '600',
      color: palette.muted,
    },
    segmentedTextActive: {
      color: isDark ? palette.heroText : palette.heroBg,
      fontWeight: '700',
    },

    // Soft Search Bar
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: searchBg,
      borderRadius: 14,
      paddingHorizontal: 13,
      minHeight: 44,
      gap: 8,
      marginBottom: 14,
    },
    searchInput: {
      flex: 1,
      color: palette.text,
      fontSize: size(15),
      paddingVertical: 8,
    },
    scrollContent: {
      paddingBottom: 32,
      gap: 18,
    },

    // Open, Breathable Calendar Card (zero spreadsheet grid lines)
    calendarCard: {
      backgroundColor: palette.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.border,
      paddingBottom: 12,
      overflow: 'hidden',
    },
    periodBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingTop: 14,
      paddingBottom: 10,
    },
    periodNavBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: searchBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    periodTitleGroup: {
      alignItems: 'center',
      gap: 2,
    },
    periodTitle: {
      fontSize: size(16),
      fontWeight: '800',
      color: palette.text,
      letterSpacing: -0.2,
    },
    periodCounts: {
      fontSize: size(12),
      fontWeight: '500',
      color: palette.muted,
      fontVariant: ['tabular-nums'],
    },
    weekdayRow: {
      flexDirection: 'row',
      paddingHorizontal: 8,
      paddingVertical: 6,
    },
    weekdayLabel: {
      flex: 1,
      textAlign: 'center',
      fontSize: size(11),
      fontWeight: '600',
      color: palette.muted,
    },
    monthGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: 8,
    },
    dayCell: {
      width: '14.285%',
      minHeight: 46,
      paddingVertical: 4,
      alignItems: 'center',
      justifyContent: 'flex-start',
      borderRadius: 12,
      gap: 3,
    },
    dayCellSelected: {
      backgroundColor: chipActiveBg,
    },
    dayNumberCircle: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayNumberCircleToday: {
      backgroundColor: palette.primary,
    },
    dayNumberText: {
      fontSize: size(13),
      fontWeight: '600',
      color: palette.text,
      fontVariant: ['tabular-nums'],
    },
    dayNumberMuted: {
      color: palette.muted,
      opacity: 0.35,
    },
    dayNumberTodayText: {
      color: palette.primaryText,
      fontWeight: '700',
    },
    dotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
    },
    dotTaskHigh: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: '#DC2626',
    },
    dotTaskMed: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: '#D97706',
    },
    dotTaskDone: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: '#16A34A',
    },
    dotIncome: {
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: palette.primary,
    },
  });

  return {
    ...core,
    ...getCalendarViewStyles(palette, isDark, largeText),
    ...getCalendarDayModalStyles(palette, isDark, largeText),
    ...getCalendarEditorStyles(palette, isDark, largeText),
  };
}
