import { StyleSheet } from 'react-native';
import { scaleFontSize, typography, type ThemeColors } from './theme';

export function getVaultListStyles(
  palette: ThemeColors,
  largeText: boolean,
  isDark = false
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const avatarBg = isDark ? '#2B1D47' : '#EFE7FC';

  return StyleSheet.create({
    content: {
      paddingHorizontal: 18,
      paddingBottom: 40,
      gap: 14,
    },
    sectionLabel: {
      fontSize: size(12),
      fontWeight: '600',
      color: palette.muted,
      paddingHorizontal: 4,
      marginBottom: -4,
    },
    listSurface: {
      backgroundColor: palette.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.border,
      overflow: 'hidden',
    },
    listRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 14,
      paddingVertical: 13,
      gap: 12,
      minHeight: 68,
    },
    listRowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
      marginLeft: 68,
    },
    avatarTile: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: avatarBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarTileFav: {
      backgroundColor: palette.heroBg,
    },
    avatarLetter: {
      fontSize: size(16),
      fontWeight: '800',
      color: palette.primary,
    },
    avatarLetterFav: {
      color: '#FFFFFF',
    },
    rowBody: {
      flex: 1,
      gap: 2,
    },
    rowTitleLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    cardTitle: {
      color: palette.text,
      fontSize: size(15),
      fontWeight: '700',
      letterSpacing: -0.2,
      flexShrink: 1,
    },
    cardSubtitle: {
      color: palette.muted,
      fontSize: size(13),
      fontWeight: '400',
    },
    rowTrailing: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    quickIconBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },

    // Modern 2-Column Grid Tiles
    gridWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: 12,
    },
    gridCard: {
      width: '48%',
      backgroundColor: palette.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: palette.border,
      padding: 15,
      gap: 16,
      minHeight: 132,
      justifyContent: 'space-between',
    },
    gridTopRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },
    gridTextGroup: {
      gap: 2,
    },
    gridTagHint: {
      fontSize: size(11),
      color: palette.primary,
      fontWeight: '600',
      marginTop: 2,
    },

    // Quiet Footer Hint
    footerHint: {
      fontSize: size(12),
      color: palette.muted,
      textAlign: 'center',
      paddingTop: 4,
    },

    // Empty & Banners
    emptyCard: {
      backgroundColor: palette.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: palette.border,
      paddingVertical: 36,
      paddingHorizontal: 24,
      alignItems: 'center',
      gap: 10,
      marginTop: 6,
    },
    emptyTitle: {
      color: palette.text,
      fontSize: size(18),
      fontWeight: '700',
      textAlign: 'center',
      letterSpacing: -0.2,
    },
    emptyBody: {
      color: palette.muted,
      fontSize: size(14),
      textAlign: 'center',
      lineHeight: size(20),
      maxWidth: 250,
    },
    infoBanner: {
      backgroundColor: palette.primaryLight,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    infoBannerText: {
      color: palette.text,
      fontSize: size(13),
      fontWeight: '600',
    },
    error: {
      color: palette.danger,
      fontSize: size(typography.small),
      fontWeight: '600',
    },
    pressed: { opacity: 0.65 },
    disabled: { opacity: 0.5 },
  });
}
