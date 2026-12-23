import { StyleSheet } from 'react-native';
import { scaleFontSize, type ThemeColors } from './theme';

export function getTaskModalStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const insetBg = palette.surfaceSoft;
  const chipIdleBg = isDark ? '#211932' : '#EFE8FA';
  const chipActiveBg = isDark ? palette.primary : palette.heroBg;

  return StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(13, 9, 22, 0.56)',
      justifyContent: 'flex-end',
    },
    modalCard: {
      backgroundColor: palette.surface,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: palette.border,
      maxHeight: '92%',
      paddingBottom: 14,
      overflow: 'hidden',
    },
    sheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: palette.border,
      alignSelf: 'center',
      marginTop: 10,
      marginBottom: 4,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.border,
    },
    modalTitle: {
      color: palette.text,
      fontSize: size(18),
      fontWeight: '800',
      letterSpacing: -0.3,
    },
    modalCloseCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: insetBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalBody: {
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: 18,
      gap: 14,
    },
    titleHeroInput: {
      fontSize: size(20),
      fontWeight: '700',
      color: palette.text,
      letterSpacing: -0.3,
      paddingVertical: 6,
    },
    descHeroInput: {
      fontSize: size(15),
      color: palette.text,
      lineHeight: size(21),
      minHeight: 54,
      textAlignVertical: 'top',
      paddingVertical: 4,
    },
    modalGroupCard: {
      backgroundColor: insetBg,
      borderRadius: 16,
      overflow: 'hidden',
    },
    modalGroupRow: {
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 8,
    },
    modalGroupDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    fieldGroup: { gap: 6 },
    fieldEyebrow: {
      color: palette.muted,
      fontSize: size(12),
      fontWeight: '600',
    },
    modalInput: {
      minHeight: 40,
      backgroundColor: palette.surface,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
      color: palette.text,
      fontSize: size(14),
    },
    presetRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    presetButton: {
      minHeight: 30,
      paddingHorizontal: 11,
      borderRadius: 999,
      backgroundColor: palette.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    presetButtonLabel: {
      fontSize: size(12),
      fontWeight: '600',
      color: palette.primary,
    },
    segmentedRow: {
      flexDirection: 'row',
      gap: 6,
    },
    segmentPill: {
      flex: 1,
      minHeight: 36,
      paddingHorizontal: 8,
      borderRadius: 10,
      backgroundColor: palette.surface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },
    segmentPillActive: {
      backgroundColor: chipActiveBg,
    },
    segmentLabel: {
      fontSize: size(13),
      fontWeight: '600',
      color: palette.muted,
    },
    segmentLabelActive: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    priorityDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    modalFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: palette.border,
    },
    secondaryBtn: {
      flex: 1,
      minHeight: 46,
      paddingHorizontal: 16,
      borderRadius: 12,
      backgroundColor: chipIdleBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryBtnText: {
      color: palette.text,
      fontSize: size(14),
      fontWeight: '600',
    },
    primaryBtn: {
      flex: 1,
      minHeight: 46,
      paddingHorizontal: 20,
      borderRadius: 12,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryBtnText: {
      color: palette.primaryText,
      fontSize: size(14),
      fontWeight: '700',
    },
    dangerTextBtn: {
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dangerTextLabel: {
      color: palette.danger,
      fontSize: size(14),
      fontWeight: '600',
    },
  });
}
