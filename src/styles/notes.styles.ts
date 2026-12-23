import { StyleSheet } from 'react-native';
import { getNoteEditorStyles } from './noteEditor.styles';
import { getNoteModalStyles } from './noteModals.styles';
import { scaleFontSize, type ThemeColors } from './theme';

export function getNotesStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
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
    screenContainer: {
      flex: 1,
      paddingHorizontal: 18,
    },
    topHeader: {
      paddingBottom: 14,
      gap: 3,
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
    headerSubtitle: {
      fontSize: size(13),
      color: palette.muted,
      fontWeight: '500',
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
    primaryActionPressed: {
      opacity: 0.72,
    },
    searchToolbarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    searchRow: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: searchBg,
      borderRadius: 14,
      paddingHorizontal: 13,
      minHeight: 46,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      fontSize: size(15),
      color: palette.text,
      paddingVertical: 8,
    },
    clearButton: {
      minHeight: 30,
      minWidth: 30,
      alignItems: 'center',
      justifyContent: 'center',
    },
    folderFilterScroll: {
      paddingBottom: 14,
      gap: 8,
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
      fontSize: size(13),
      fontWeight: '600',
      color: isDark ? '#C9B8E8' : '#53466B',
      includeFontPadding: false,
    },
    filterChipTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    listContent: {
      paddingBottom: 28,
      gap: 14,
    },
    listSurface: {
      backgroundColor: palette.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.border,
      overflow: 'hidden',
    },
    card: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    cardDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
      marginLeft: 16,
    },
    cardPressed: {
      opacity: 0.65,
    },
    cardMain: {
      flex: 1,
      gap: 3,
    },
    cardTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    cardTitle: {
      fontSize: size(15),
      fontWeight: '700',
      color: palette.text,
      letterSpacing: -0.2,
      flexShrink: 1,
    },
    cardPreview: {
      fontSize: size(13),
      color: palette.muted,
      lineHeight: size(19),
    },
    cardMeta: {
      fontSize: size(12),
      fontWeight: '500',
      color: palette.muted,
      marginTop: 2,
    },
    moreIconBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footerHint: {
      fontSize: size(12),
      color: palette.muted,
      textAlign: 'center',
    },
  });

  return {
    ...core,
    ...getNoteModalStyles(palette, isDark, largeText),
    ...getNoteEditorStyles(palette, isDark, largeText),
  };
}
