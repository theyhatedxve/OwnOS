import { StyleSheet } from 'react-native';
import { scaleFontSize, type ThemeColors } from './theme';

export function getCalendarDayModalStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const insetBg = palette.surfaceSoft;
  const mintText = isDark ? '#6EE7B7' : '#1B6E36';
  const amberText = isDark ? '#F7D070' : '#92400E';
  const highText = isDark ? '#FCA5A5' : '#B91C1C';

  return StyleSheet.create({
    dayBadge: {
      width: 46,
      height: 46,
      borderRadius: 15,
      backgroundColor: isDark ? '#2B1D47' : '#EFE7FC',
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayBadgeToday: {
      backgroundColor: palette.primary,
    },
    dayBadgeNumber: {
      fontSize: size(20),
      fontWeight: '800',
      color: isDark ? palette.heroText : palette.heroBg,
      fontVariant: ['tabular-nums'],
    },
    dayBadgeNumberToday: {
      color: '#FFFFFF',
    },
    dayHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    daySection: {
      gap: 6,
    },
    daySectionLabel: {
      fontSize: size(12),
      fontWeight: '700',
      color: palette.muted,
      paddingHorizontal: 4,
    },
    dayGroupCard: {
      backgroundColor: insetBg,
      borderRadius: 16,
      overflow: 'hidden',
    },
    dayItemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 13,
      gap: 10,
    },
    dayItemDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
      marginLeft: 32,
    },
    dayItemDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    dayItemTitle: {
      flex: 1,
      fontSize: size(14),
      fontWeight: '600',
      color: palette.text,
    },
    dayItemTitleDone: {
      textDecorationLine: 'line-through',
      color: palette.muted,
    },
    dayItemMeta: {
      fontSize: size(12),
      fontWeight: '600',
      color: palette.muted,
      fontVariant: ['tabular-nums'],
    },
    dayItemMetaIncome: {
      color: mintText,
      fontWeight: '700',
    },
    dayItemMetaWarn: {
      color: amberText,
    },
    dayItemMetaHigh: {
      color: highText,
    },
    dayEmptyWrap: {
      alignItems: 'center',
      paddingVertical: 28,
      paddingHorizontal: 16,
      gap: 6,
    },
    dayEmptyIconCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: insetBg,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    dayEmptyTitle: {
      fontSize: size(16),
      fontWeight: '700',
      color: palette.text,
    },
    dayEmptySubtitle: {
      fontSize: size(13),
      color: palette.muted,
      textAlign: 'center',
    },
  });
}
