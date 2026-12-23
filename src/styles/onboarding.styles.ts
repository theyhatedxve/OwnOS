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
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'space-between',
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: spacing.xl,
      gap: spacing.xl,
    },
    mainStack: { gap: spacing.xl },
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
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    progressTrack: { flex: 1, flexDirection: 'row', gap: 6 },
    progressSeg: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      backgroundColor: palette.border,
    },
    progressSegActive: { backgroundColor: palette.primary },
    stepLabel: {
      color: palette.muted,
      fontSize: s(12),
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    headerBlock: { gap: 6 },
    stageTitle: {
      color: palette.text,
      fontSize: s(30),
      fontWeight: '800',
      lineHeight: s(36),
      letterSpacing: -0.9,
    },
    stageSubtitle: {
      color: palette.muted,
      fontSize: s(14),
      lineHeight: s(20),
      fontWeight: '500',
    },
    bodyStack: { gap: spacing.lg },
    bottomDock: { gap: 10, paddingTop: spacing.sm },
    // Kept for any secondary screens referencing legacy shell slots
    stageIconBadge: {
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: palette.heroBg,
      borderWidth: 1,
      borderColor: palette.heroBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

  return { ...layout, ...controls };
}
