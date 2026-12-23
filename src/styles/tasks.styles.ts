import { StyleSheet } from 'react-native';
import { getTaskEditorStyles } from './taskEditor.styles';
import { getTaskListStyles } from './taskList.styles';
import { getTaskModalStyles } from './taskModal.styles';
import { scaleFontSize, type ThemeColors } from './theme';

export function getTasksStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const chipIdleBg = isDark ? '#211932' : '#EFE8FA';
  const chipActiveBg = isDark ? palette.primary : palette.heroBg;
  const searchBg = palette.surfaceSoft;
  const trackBg = isDark ? '#262D3B' : '#E2DFD7';

  const core = StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: palette.background,
    },
    screenContainer: {
      flex: 1,
      paddingHorizontal: 18,
    },

    // Large-Title Mobile Header (Things 3 / Linear style)
    topHeader: {
      paddingBottom: 14,
      gap: 6,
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
    newTaskButton: {
      minHeight: 44,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    newTaskButtonPressed: {
      opacity: 0.72,
    },
    newTaskButtonLabel: {
      color: palette.primaryText,
      fontSize: size(14),
      fontWeight: '700',
    },
    progressRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    heroProgressTrack: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: trackBg,
      overflow: 'hidden',
    },
    heroProgressFill: {
      height: '100%',
      borderRadius: 2,
      backgroundColor: palette.primary,
    },

    // Unified Soft Search Bar + Inline Sort
    toolbarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    searchBox: {
      flex: 1,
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
    inlineSortBtn: {
      height: 34,
      paddingHorizontal: 10,
      borderRadius: 10,
      backgroundColor: palette.surface,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    sortChipText: {
      fontSize: size(12),
      fontWeight: '600',
      color: palette.primary,
    },
    tagsScroll: {
      paddingBottom: 14,
      gap: 8,
    },
    filterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 14,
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
    filterChipLabel: {
      fontSize: size(13),
      fontWeight: '600',
      color: isDark ? '#C9B8E8' : '#53466B',
      includeFontPadding: false,
    },
    filterChipLabelActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
  });

  return {
    ...core,
    ...getTaskListStyles(palette, isDark, largeText),
    ...getTaskModalStyles(palette, isDark, largeText),
    ...getTaskEditorStyles(palette, largeText),
  };
}
