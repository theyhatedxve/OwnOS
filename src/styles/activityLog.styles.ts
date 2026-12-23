import { StyleSheet } from 'react-native';

import { scaleFontSize, type ThemeColors } from './theme';

export function getActivityLogStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (v: number) => scaleFontSize(v, largeText);
  const purple = '#7525D8';
  const softBg = isDark ? '#1E1630' : '#F3EEF9';
  const activeBg = isDark ? '#322052' : '#EADCFB';

  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: palette.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingTop: 12,
      paddingBottom: 6,
      gap: 10,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      flex: 1,
    },
    backBtn: {
      width: 44,
      height: 44,
      borderRadius: 15,
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: palette.text,
      fontSize: size(24),
      fontWeight: '800',
      letterSpacing: -0.4,
      flexShrink: 1,
    },
    clearBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 38,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
    },
    clearBtnText: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '700',
    },
    subtitle: {
      color: palette.muted,
      fontSize: size(13),
      fontWeight: '500',
      paddingHorizontal: 18,
      marginBottom: 12,
    },
    filterScroll: {
      paddingHorizontal: 18,
      gap: 8,
      paddingBottom: 14,
    },
    filterChip: {
      height: 34,
      paddingHorizontal: 13,
      borderRadius: 12,
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterChipActive: {
      backgroundColor: activeBg,
      borderColor: purple,
    },
    filterChipText: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '600',
    },
    filterChipTextActive: {
      color: palette.primary,
      fontWeight: '800',
    },
    scrollContent: {
      paddingHorizontal: 18,
      paddingBottom: 36,
    },
    feedCard: {
      backgroundColor: palette.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: palette.border,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 15,
      paddingVertical: 14,
      gap: 12,
    },
    rowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowMid: {
      flex: 1,
      gap: 2,
    },
    rowTitle: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '800',
    },
    rowDetail: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '500',
    },
    rowTime: {
      color: palette.muted,
      fontSize: size(11),
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
    },
    emptyCard: {
      backgroundColor: palette.surface,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: palette.border,
      paddingHorizontal: 24,
      paddingVertical: 36,
      alignItems: 'center',
      gap: 10,
    },
    emptyIcon: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: softBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyTitle: {
      color: palette.text,
      fontSize: size(17),
      fontWeight: '800',
      textAlign: 'center',
    },
    emptyBody: {
      color: palette.muted,
      fontSize: size(13),
      lineHeight: size(20),
      textAlign: 'center',
    },
    errorBanner: {
      marginHorizontal: 18,
      marginBottom: 12,
      backgroundColor: isDark ? '#351420' : '#FFF1F2',
      borderRadius: 14,
      padding: 12,
    },
    errorText: {
      color: isDark ? '#FB7185' : '#BE123C',
      fontSize: size(13),
      fontWeight: '600',
    },
    pressed: {
      opacity: 0.82,
    },
    disabled: {
      opacity: 0.45,
    },
  });
}
