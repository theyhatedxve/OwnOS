import { StyleSheet } from 'react-native';
import { scaleFontSize, type ThemeColors } from './theme';

export function getNoteEditorStyles(
  palette: ThemeColors,
  isDark: boolean,
  largeText: boolean
) {
  const size = (value: number) => scaleFontSize(value, largeText);
  const insetBg = isDark ? '#1A1328' : '#F4EFFC';
  const chipIdleBg = isDark ? '#211932' : '#F3EEF9';
  const chipActiveBg = isDark ? '#332154' : '#EADCFB';
  const toolbarBg = isDark ? '#211932' : '#F2EEF8';

  return StyleSheet.create({
    editorKeyboardWrap: {
      flex: 1,
    },
    editorTopBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 10,
      gap: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.border,
    },
    editorHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    backIconButton: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: palette.surface,
      borderWidth: 1,
      borderColor: palette.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    breadcrumbRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      flex: 1,
    },
    breadcrumbParent: {
      fontSize: size(14),
      fontWeight: '600',
      color: palette.muted,
    },
    breadcrumbCurrent: {
      fontSize: size(14),
      fontWeight: '700',
      color: palette.text,
      flexShrink: 1,
    },
    topBarRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    saveCheckButton: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: palette.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    editorScrollContent: {
      flexGrow: 1,
      paddingHorizontal: 18,
      paddingTop: 16,
      paddingBottom: 36,
      gap: 14,
    },
    editorSurface: {
      backgroundColor: palette.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: palette.border,
      padding: 18,
      gap: 14,
    },
    editorTitleInput: {
      fontSize: size(24),
      fontWeight: '800',
      color: palette.text,
      letterSpacing: -0.4,
      paddingVertical: 2,
    },
    metaGrid: {
      gap: 8,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    metaKey: {
      width: 104,
      fontSize: size(13),
      color: palette.muted,
      fontWeight: '500',
    },
    metaValue: {
      flex: 1,
      fontSize: size(13),
      color: palette.text,
      fontWeight: '700',
    },
    labelsRow: {
      flex: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    labelPill: {
      backgroundColor: chipIdleBg,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    labelPillText: {
      fontSize: size(12),
      fontWeight: '600',
      color: palette.text,
    },
    labelPillFav: {
      backgroundColor: chipActiveBg,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    labelPillFavText: {
      fontSize: size(12),
      fontWeight: '700',
      color: palette.primary,
    },
    formatToolbarWrap: {
      backgroundColor: toolbarBg,
      borderRadius: 14,
      paddingHorizontal: 8,
      paddingVertical: 6,
    },
    formatToolbarContent: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    formatBtn: {
      minHeight: 34,
      minWidth: 34,
      paddingHorizontal: 9,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    formatBtnActive: {
      backgroundColor: chipActiveBg,
    },
    formatBtnLabel: {
      fontSize: size(13),
      fontWeight: '700',
      color: palette.text,
    },
    formatDivider: {
      width: 1,
      height: 18,
      backgroundColor: palette.border,
      marginHorizontal: 4,
    },
    richEditorContainer: {
      minHeight: 240,
      gap: 4,
      paddingTop: 2,
    },
    richBlockRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    richBulletPrefix: {
      color: palette.primary,
      fontSize: size(16),
      fontWeight: '800',
      lineHeight: size(24),
      paddingTop: 4,
      minWidth: 16,
      textAlign: 'center',
    },
    richNumberPrefix: {
      color: palette.primary,
      fontSize: size(14),
      fontWeight: '700',
      lineHeight: size(24),
      paddingTop: 4,
      minWidth: 20,
    },
    richBlockInput: {
      flex: 1,
      fontSize: size(15),
      lineHeight: size(23),
      color: palette.text,
      paddingVertical: 4,
      paddingHorizontal: 0,
    },
    richBlockH1: {
      fontSize: size(23),
      lineHeight: size(30),
      fontWeight: '800',
      letterSpacing: -0.4,
    },
    richBlockH2: {
      fontSize: size(19),
      lineHeight: size(26),
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    richBlockCode: {
      backgroundColor: insetBg,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
      fontFamily: 'monospace',
      fontSize: size(14),
      color: palette.primary,
    },
    editorBodyInput: {
      minHeight: 260,
      fontSize: size(15),
      lineHeight: size(23),
      color: palette.text,
      textAlignVertical: 'top',
      paddingTop: 4,
    },
    saveStatusFooter: {
      fontSize: size(12),
      color: palette.muted,
      textAlign: 'right',
    },
  });
}
