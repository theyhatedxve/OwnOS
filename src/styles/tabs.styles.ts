import { StyleSheet } from 'react-native';
import {
  scaleFontSize,
  typography,
  type ThemeColors,
} from './theme';

export function getTabsStyles(
  palette: ThemeColors,
  largeText: boolean,
  bottomInset = 0,
  isDark = false
) {
  const barHeight = largeText ? 70 : 64;
  const circleSize = largeText ? 62 : 58;
  const ringPadding = 4;
  const haloSize = circleSize + ringPadding * 2;
  const labelSize = scaleFontSize(typography.caption, largeText);

  return StyleSheet.create({
    wrapper: {
      backgroundColor: palette.background,
      paddingHorizontal: 14,
      paddingTop: 26,
      paddingBottom: Math.max(bottomInset, 10) + 4,
      overflow: 'visible',
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      backgroundColor: palette.surface,
      borderRadius: 26,
      borderWidth: 1,
      borderColor: palette.border,
      height: barHeight,
      paddingHorizontal: 8,
      paddingBottom: largeText ? 9 : 8,
      overflow: 'visible',
      shadowColor: isDark ? '#000000' : '#251A35',
      shadowOpacity: isDark ? 0.34 : 0.09,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
    tabButton: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 3,
      paddingVertical: 2,
    },
    homeSlot: {
      flex: 1.05,
      alignItems: 'center',
      justifyContent: 'flex-end',
      overflow: 'visible',
    },
    homeHalo: {
      width: haloSize,
      height: haloSize,
      borderRadius: haloSize / 2,
      backgroundColor: palette.background,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: -(haloSize * 0.52),
      marginBottom: 2,
    },
    homeCircle: {
      width: circleSize,
      height: circleSize,
      borderRadius: circleSize / 2,
      backgroundColor: palette.surface,
      borderWidth: 1.5,
      borderColor: palette.border,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: palette.primary,
      shadowOpacity: 0.14,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 5,
    },
    homeCircleFocused: {
      backgroundColor: palette.primary,
      borderColor: palette.primary,
      shadowOpacity: 0.32,
    },
    homeCirclePressed: {
      transform: [{ scale: 0.95 }],
      opacity: 0.9,
    },
    activeDot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: palette.primary,
      position: 'absolute',
      top: -6,
    },
    label: {
      fontSize: labelSize,
      fontWeight: '500',
      color: palette.muted,
      letterSpacing: 0.1,
    },
    labelFocused: {
      fontWeight: '700',
      color: palette.primary,
    },
    tabPressed: {
      opacity: 0.65,
    },
  });
}
