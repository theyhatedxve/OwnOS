import { StyleSheet } from 'react-native';
import { getFolderEditorStyles } from './folderEditor.styles';
import { getFolderModalStyles } from './folderModals.styles';
import { colors, scaleFontSize, spacing, type ThemeColors } from './theme';

export function getFoldersStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const trackBg = isDark ? '#1A1328' : '#EDE6F7';
  const chipIdleBg = isDark ? '#1A1328' : '#F2ECF9';

  const core = StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: palette.background,
    },
    screenContainer: {
      flex: 1,
      paddingHorizontal: 16,
    },

    // Open-Canvas Large-Title Header
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      paddingTop: 4,
      paddingBottom: 14,
    },
    titleCluster: {
      flex: 1,
      gap: 2,
    },
    headerTitle: {
      fontSize: size(30),
      fontWeight: '800',
      color: palette.text,
      letterSpacing: -0.7,
    },
    headerSubtitle: {
      fontSize: size(13),
      color: palette.muted,
      fontWeight: '500',
    },
    plusCircleBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scopeSeg: {
      flexDirection: 'row',
      backgroundColor: trackBg,
      borderRadius: 14,
      padding: 4,
      gap: 4,
      marginBottom: 12,
    },
    scopeTab: {
      flex: 1,
      minHeight: 38,
      paddingHorizontal: 12,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scopeTabActive: {
      backgroundColor: '#2B0D4F',
    },
    scopeTabText: {
      fontSize: size(13),
      fontWeight: '700',
      color: palette.muted,
    },
    scopeTabTextActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    primaryActionPressed: {
      opacity: 0.82,
    },
    primaryActionLabel: {
      color: palette.primaryText,
      fontSize: size(14),
      fontWeight: '700',
    },

    // Sort & View Toggle Row
    controlsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 14,
    },
    sortPill: {
      height: 34,
      paddingHorizontal: 12,
      borderRadius: 10,
      backgroundColor: chipIdleBg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    sortPillText: {
      fontSize: size(12),
      fontWeight: '600',
      color: palette.text,
    },
    viewToggle: {
      flexDirection: 'row',
      backgroundColor: chipIdleBg,
      borderRadius: 10,
      padding: 3,
      gap: 2,
    },
    viewToggleBtn: {
      width: 32,
      height: 30,
      borderRadius: 7,
      alignItems: 'center',
      justifyContent: 'center',
    },
    viewToggleBtnActive: {
      backgroundColor: palette.surface,
    },

    // Grid View (clean flat cards, no accent stripe)
    gridWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      paddingBottom: 28,
    },
    gridCard: {
      width: '48.1%',
      backgroundColor: palette.surface,
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.border,
      padding: 15,
      gap: 14,
    },
    gridCardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    // List View (single hairline-divided surface)
    listContent: {
      paddingBottom: 28,
    },
    listSurface: {
      backgroundColor: palette.surface,
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.border,
      overflow: 'hidden',
    },
    listCard: {
      paddingHorizontal: 16,
      paddingVertical: 13,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    listRowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },

    colorIconBox: {
      width: 38,
      height: 38,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    moreBtn: {
      width: 30,
      height: 30,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    folderNameText: {
      fontSize: size(15),
      fontWeight: '700',
      color: palette.text,
    },
    folderMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 2,
    },
    folderMetaText: {
      fontSize: size(12),
      fontWeight: '500',
      color: palette.muted,
    },
    cardPressed: {
      opacity: 0.72,
    },

    // Empty & Loading States
    centerState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xxl,
    },
    emptyCard: {
      backgroundColor: palette.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: palette.border,
      paddingHorizontal: 24,
      paddingVertical: 32,
      alignItems: 'center',
      marginTop: 4,
    },
    emptyTitle: {
      fontSize: size(17),
      fontWeight: '700',
      color: palette.text,
      textAlign: 'center',
    },
    emptyMessage: {
      fontSize: size(13),
      color: palette.muted,
      textAlign: 'center',
      lineHeight: size(20),
      marginTop: 6,
      maxWidth: 260,
    },
    emptyCtaButton: {
      minHeight: 44,
      paddingHorizontal: 20,
      borderRadius: 12,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 18,
    },
  });

  return {
    ...core,
    ...getFolderModalStyles(palette, isDark, largeText),
    ...getFolderEditorStyles(palette, isDark, largeText),
  };
}

export const foldersStyles = getFoldersStyles(colors, false, false);
