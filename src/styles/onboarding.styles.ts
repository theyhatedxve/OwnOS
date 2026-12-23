import { StyleSheet } from 'react-native';
import { scaleFontSize, spacing, type ThemeColors } from './theme';
import { getOnboardingControlStyles } from './onboardingControls.styles';

export function getStageBg(palette: ThemeColors): string {
  return palette.heroBg;
}

export function getOnboardingStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const s = (n: number) => scaleFontSize(n, largeText);
  const controls = getOnboardingControlStyles(palette, isDark, largeText);

  const layout = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: palette.background },
    flex: { flex: 1 },
    scrollContent: { flexGrow: 1, paddingBottom: spacing.xxl },
    stage: {
      backgroundColor: palette.heroBg,
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: 46,
      overflow: 'hidden',
      gap: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: palette.heroBorder,
    },
    stageGlow: {
      position: 'absolute',
      top: -64,
      right: -52,
      width: 210,
      height: 210,
      borderRadius: 105,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.10)',
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: 40,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: palette.heroSurface,
      borderWidth: 1,
      borderColor: palette.heroBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    progressTrack: { flex: 1, flexDirection: 'row', gap: 6 },
    progressSeg: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      backgroundColor: 'rgba(255, 255, 255, 0.18)',
    },
    progressSegActive: { backgroundColor: palette.primary },
    stepLabel: {
      color: palette.heroMuted,
      fontSize: s(12),
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    stageHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.lg,
    },
    stageTextCol: { flex: 1, gap: 6 },
    stageTitle: {
      color: palette.heroText,
      fontSize: s(28),
      fontWeight: '800',
      lineHeight: s(34),
      letterSpacing: -0.7,
    },
    stageSubtitle: {
      color: palette.heroMuted,
      fontSize: s(14),
      lineHeight: s(20),
      fontWeight: '500',
    },
    avatarRing: {
      width: 66,
      height: 66,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: palette.primary,
      overflow: 'hidden',
    },
    avatarImage: { width: '100%', height: '100%' },
    avatarInitials: { color: '#FFFFFF', fontSize: s(22), fontWeight: '800' },
    stageIconBadge: {
      width: 56,
      height: 56,
      borderRadius: 18,
      backgroundColor: palette.heroSurface,
      borderWidth: 1,
      borderColor: palette.heroBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetWrap: {
      paddingHorizontal: spacing.xl,
      marginTop: -24,
      gap: spacing.md,
    },
    card: {
      backgroundColor: palette.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: palette.border,
      padding: spacing.xl,
      gap: spacing.lg,
    },
  });

  return { ...layout, ...controls };
}
