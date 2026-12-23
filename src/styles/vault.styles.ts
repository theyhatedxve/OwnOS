import { StyleSheet } from 'react-native';
import { getVaultListStyles } from './vaultList.styles';
import { getVaultModalStyles } from './vaultModals.styles';
import { scaleFontSize, type ThemeColors } from './theme';

export function getVaultStyles(
  palette: ThemeColors,
  largeText: boolean,
  isDark = false
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const chipIdleBg = isDark ? '#211932' : '#EFE8FA';
  const chipActiveBg = isDark ? palette.primary : palette.heroBg;
  const searchBg = palette.surfaceSoft;

  const core = StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: palette.background,
    },
    topHeader: {
      paddingHorizontal: 18,
      paddingBottom: 14,
      gap: 4,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    backBtn: {
      width: 38,
      height: 38,
      marginLeft: -8,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: isDark ? palette.heroText : palette.heroBg,
      fontSize: size(30),
      fontWeight: '800',
      letterSpacing: -0.9,
    },
    countMeta: {
      color: palette.muted,
      fontSize: size(13),
      fontWeight: '500',
      paddingLeft: 38,
      fontVariant: ['tabular-nums'],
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
    searchRow: {
      paddingHorizontal: 18,
      marginBottom: 12,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: searchBg,
      borderRadius: 14,
      paddingLeft: 13,
      paddingRight: 6,
      minHeight: 46,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      color: palette.text,
      fontSize: size(15),
      paddingVertical: 8,
    },
    inlineViewBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: palette.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tagsScroll: {
      paddingHorizontal: 18,
      paddingBottom: 14,
      gap: 8,
    },
    tagChip: {
      minHeight: 34,
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: chipIdleBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tagChipActive: {
      backgroundColor: chipActiveBg,
    },
    tagChipText: {
      fontSize: size(13),
      fontWeight: '600',
      color: isDark ? '#C9B8E8' : '#53466B',
      includeFontPadding: false,
    },
    tagChipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
  });

  return {
    ...core,
    ...getVaultListStyles(palette, largeText, isDark),
    ...getVaultModalStyles(palette, largeText, isDark),
  };
}
