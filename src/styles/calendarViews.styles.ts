import { StyleSheet } from 'react-native';
import { scaleFontSize, type ThemeColors } from './theme';

export function getCalendarViewStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const insetBg = isDark ? '#1A1328' : '#F4F0FA';
  const mintBg = isDark ? '#143322' : '#E6F7ED';
  const mintText = isDark ? '#6EE7B7' : '#1B6E36';
  const medBg = isDark ? '#3B2D12' : '#FEF3C7';
  const medText = isDark ? '#F7D070' : '#92400E';
  const highBg = isDark ? '#3B1822' : '#FEE2E2';
  const highText = isDark ? '#FCA5A5' : '#B91C1C';

  return StyleSheet.create({
    weekList: { paddingHorizontal: 14 },
    weekDayRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      paddingVertical: 12,
      gap: 12,
    },
    weekDayDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    weekDayCol: {
      width: 42,
      alignItems: 'center',
      gap: 2,
    },
    weekDayName: {
      fontSize: size(10),
      fontWeight: '700',
      color: palette.muted,
    },
    weekDayItems: { flex: 1, gap: 6 },
    weekEmptyText: {
      fontSize: size(12),
      color: palette.muted,
      paddingTop: 6,
    },
    yearGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      padding: 12,
      justifyContent: 'space-between',
      gap: 10,
    },
    yearMonthCard: {
      width: '48%',
      backgroundColor: insetBg,
      borderRadius: 14,
      padding: 13,
      alignItems: 'center',
      gap: 3,
    },
    yearMonthTitle: {
      fontSize: size(15),
      fontWeight: '700',
      color: palette.text,
    },
    yearMonthSub: {
      fontSize: size(12),
      color: palette.muted,
    },
    yearMonthIncome: {
      fontSize: size(12),
      fontWeight: '700',
      color: palette.primary,
      fontVariant: ['tabular-nums'],
    },
    scheduleItemPill: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: insetBg,
      gap: 8,
    },
    scheduleItemPillHigh: { backgroundColor: highBg },
    scheduleItemPillMed: { backgroundColor: medBg },
    scheduleItemPillIncome: { backgroundColor: mintBg },
    scheduleItemTitle: {
      flex: 1,
      fontSize: size(14),
      fontWeight: '600',
      color: palette.text,
    },
    scheduleItemTitleDone: {
      textDecorationLine: 'line-through',
      color: palette.muted,
    },
    scheduleItemBadge: {
      fontSize: size(12),
      fontWeight: '600',
      color: palette.muted,
    },
    scheduleItemBadgeHigh: { color: highText },
    scheduleItemBadgeMed: { color: medText },
    scheduleItemBadgeIncome: {
      color: mintText,
      fontVariant: ['tabular-nums'],
    },

    // Snapshot Blocks (heading outside grouped white surface)
    snapshotBlock: { gap: 8 },
    snapshotTitle: {
      fontSize: size(14),
      fontWeight: '700',
      color: palette.text,
      paddingHorizontal: 4,
      letterSpacing: -0.1,
    },
    snapshotCard: {
      backgroundColor: palette.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.border,
      overflow: 'hidden',
    },
    snapshotRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 13,
      gap: 10,
    },
    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    snapshotLabel: {
      fontSize: size(14),
      color: palette.muted,
      fontWeight: '500',
    },
    snapshotValue: {
      fontSize: size(14),
      fontWeight: '700',
      color: palette.text,
      fontVariant: ['tabular-nums'],
    },
    snapshotDangerValue: {
      fontSize: size(14),
      fontWeight: '700',
      color: palette.danger,
      fontVariant: ['tabular-nums'],
    },
    upcomingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 13,
      gap: 10,
    },
    upcomingTitle: {
      flex: 1,
      fontSize: size(14),
      fontWeight: '600',
      color: palette.text,
    },
    upcomingDate: {
      fontSize: size(12),
      fontWeight: '500',
      color: palette.muted,
      fontVariant: ['tabular-nums'],
    },
    emptySnapshotText: {
      fontSize: size(13),
      color: palette.muted,
      paddingHorizontal: 16,
      paddingVertical: 16,
    },

    // Bottom Sheet Day Preview Modal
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
      maxHeight: '82%',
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
      gap: 10,
    },
    modalTitleWrap: { flex: 1, gap: 2 },
    modalTitle: {
      color: palette.text,
      fontSize: size(17),
      fontWeight: '800',
      letterSpacing: -0.2,
    },
    modalSubtitle: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '500',
    },
    modalCloseBtn: {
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
      paddingBottom: 18,
      gap: 8,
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
      backgroundColor: isDark ? '#211932' : '#EFE8FA',
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnText: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '600',
    },
  });
}
