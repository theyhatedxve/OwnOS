import { StyleSheet } from 'react-native';
import {
  radius,
  scaleFontSize,
  spacing,
  typography,
  type ThemeColors,
} from './theme';

export function getTaskListStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const doneGreen = isDark ? '#34D399' : '#1E7E4E';

  return StyleSheet.create({
    listContent: {
      paddingBottom: 32,
      gap: 20,
    },
    sectionBlock: {
      gap: 8,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 4,
    },
    sectionHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    statusDotTodo: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: palette.muted,
    },
    statusDotProgress: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: palette.primary,
    },
    statusDotDone: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: doneGreen,
    },
    sectionHeading: {
      fontSize: size(14),
      fontWeight: '700',
      color: palette.text,
      letterSpacing: -0.1,
    },
    sectionCount: {
      fontSize: size(13),
      fontWeight: '500',
      color: palette.muted,
      fontVariant: ['tabular-nums'],
    },
    sectionAddBtn: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sectionCard: {
      backgroundColor: palette.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.border,
      overflow: 'hidden',
    },
    sectionEmptyText: {
      paddingVertical: 18,
      paddingHorizontal: 16,
      fontSize: size(13),
      color: palette.muted,
    },
    card: {
      paddingHorizontal: 14,
      paddingVertical: 13,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    cardDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
      marginLeft: 48,
    },
    cardPressed: {
      opacity: 0.65,
    },
    checkboxButton: {
      paddingTop: 1,
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 1.7,
      borderColor: isDark ? '#5C4D78' : '#C4B8D8',
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxDone: {
      borderColor: doneGreen,
      backgroundColor: doneGreen,
    },
    cardMainArea: {
      flex: 1,
      gap: 3,
    },
    cardTitle: {
      fontSize: size(15),
      fontWeight: '600',
      color: palette.text,
      letterSpacing: -0.1,
    },
    cardTitleDone: {
      textDecorationLine: 'line-through',
      color: palette.muted,
    },
    cardDesc: {
      fontSize: size(13),
      color: palette.muted,
      lineHeight: size(18),
    },
    completedTimeText: {
      fontSize: size(12),
      color: palette.muted,
    },
    metaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 10,
      marginTop: 4,
    },
    metaInline: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    metaText: {
      fontSize: size(12),
      fontWeight: '500',
      color: palette.muted,
      fontVariant: ['tabular-nums'],
    },
    metaTextOverdue: {
      color: palette.danger,
      fontWeight: '600',
    },
    priorityDotHigh: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#DC2626',
    },
    priorityDotMedium: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#D97706',
    },
    priorityDotLow: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#16A34A',
    },
    tagInlineText: {
      fontSize: size(12),
      fontWeight: '500',
      color: palette.primary,
    },
    rowActionBtn: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },
    centerState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xxl,
    },
    emptyTitle: {
      fontSize: size(18),
      fontWeight: '700',
      color: palette.text,
      textAlign: 'center',
    },
    emptyMessage: {
      fontSize: size(14),
      color: palette.muted,
      textAlign: 'center',
      marginTop: 6,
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
  });
}
