import { StyleSheet } from 'react-native';
import { scaleFontSize, typography, type ThemeColors } from './theme';

export function getTabsStyles(
  palette: ThemeColors,
  largeText: boolean,
  bottomInset = 0,
  isDark = false
) {
  const barHeight = largeText ? 68 : 62;
  const circleSize = largeText ? 54 : 50;
  const labelSize = scaleFontSize(typography.caption, largeText);

  return StyleSheet.create({
    wrapper: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: 14,
      paddingTop: 12,
      paddingBottom: Math.max(bottomInset, 10) + 6,
      overflow: 'visible',
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: palette.dockBg,
      borderRadius: 32,
      borderWidth: 1,
      borderColor: palette.dockBorder,
      height: barHeight,
      paddingHorizontal: 6,
      shadowColor: '#000000',
      shadowOpacity: isDark ? 0.48 : 0.24,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 10,
    },
    tabButton: {
      flex: 1,
      height: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
    },
    homeSlot: {
      flex: 1.08,
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
    },
    homeHalo: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    homeCircle: {
      width: circleSize,
      height: circleSize,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.10)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.14)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    homeCircleFocused: {
      backgroundColor: palette.primary,
      borderColor: palette.primary,
    },
    homeCirclePressed: {
      transform: [{ scale: 0.94 }],
      opacity: 0.9,
    },
    activeDot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: palette.primary,
      position: 'absolute',
      top: 7,
    },
    label: {
      fontSize: labelSize,
      fontWeight: '600',
      color: 'rgba(248,247,244,0.58)',
      letterSpacing: 0.1,
    },
    labelFocused: {
      fontWeight: '800',
      color: palette.primary,
    },
    tabPressed: {
      opacity: 0.65,
    },
  });
}
