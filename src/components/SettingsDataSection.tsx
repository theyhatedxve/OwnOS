import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';

export type SettingsDataSectionProps = {
  onOpenBackupRestore: () => void;
  onExportCsv: () => void;
  onShareTemplate: () => void;
  onOpenImportCsv: () => void;
  onResetVault: () => void;
};

export function SettingsDataSection({
  onOpenBackupRestore,
  onExportCsv,
  onShareTemplate,
  onOpenImportCsv,
  onResetVault,
}: SettingsDataSectionProps) {
  const { palette, isDark, preferences } = usePreferences();
  const softBg = isDark ? '#1A1328' : '#F4F0FA';
  const warnBg = isDark ? '#3B2D12' : '#FEF3C7';
  const warnFg = isDark ? '#FBBF24' : '#B45309';
  const errBg = isDark ? '#351420' : '#FEECEC';
  const errFg = isDark ? '#FB7185' : '#BE123C';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  const csvRows = [
    { key: 'export', title: 'Export CSV', sub: 'Readable plain-text export', onPress: onExportCsv },
    { key: 'import', title: 'Import CSV', sub: 'Add credentials from a file', onPress: onOpenImportCsv },
    { key: 'template', title: 'Share template', sub: 'Sample columns for import', onPress: onShareTemplate },
  ];

  function renderCsvIcon(key: string) {
    if (key === 'export') return <Download size={17} color={palette.primary} strokeWidth={2.1} />;
    if (key === 'import') return <Upload size={17} color={palette.primary} strokeWidth={2.1} />;
    return <FileSpreadsheet size={17} color={palette.primary} strokeWidth={2.1} />;
  }

  return (
    <View style={styles.wrap}>
      {/* Primary Focal Point: Encrypted Backup */}
      <View style={styles.backupHero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}>
            <ShieldCheck size={20} color="#FFFFFF" strokeWidth={2.2} />
          </View>
          <View style={styles.heroCopy}>
            <Text style={[styles.heroTitle, { fontSize: size(16) }]}>
              Encrypted backup
            </Text>
            <Text style={[styles.heroSub, { fontSize: size(12) }]}>
              One protected file for moving or restoring your vault
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onOpenBackupRestore}
          style={({ pressed }) => [styles.heroBtn, pressed && styles.pressed]}
        >
          <Download size={16} color="#2B0D4F" strokeWidth={2.3} />
          <Text style={[styles.heroBtnText, { fontSize: size(14) }]}>
            Export / Import backup
          </Text>
        </Pressable>
      </View>

      {/* CSV Tools */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: palette.muted, fontSize: size(11) }]}>
          CSV FILES
        </Text>
        <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          {csvRows.map((row, idx) => (
            <View key={row.key}>
              {idx > 0 ? <View style={[styles.divider, { borderTopColor: palette.border }]} /> : null}
              <Pressable
                accessibilityRole="button"
                onPress={row.onPress}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={[styles.iconBox, { backgroundColor: softBg }]}>
                  {renderCsvIcon(row.key)}
                </View>
                <View style={styles.rowMeta}>
                  <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}>
                    {row.title}
                  </Text>
                  <Text style={[styles.rowSub, { color: palette.muted, fontSize: size(12) }]}>
                    {row.sub}
                  </Text>
                </View>
                <ChevronRight size={16} color={palette.muted} />
              </Pressable>
            </View>
          ))}
        </View>
        <View style={[styles.notice, { backgroundColor: warnBg }]}>
          <Text style={[styles.noticeText, { color: warnFg, fontSize: size(12) }]}>
            CSV files are unencrypted—anyone with the file can read saved passwords.
          </Text>
        </View>
      </View>

      {/* Danger Zone */}
      <View style={styles.section}>
        <Text style={[styles.eyebrow, { color: errFg, fontSize: size(11) }]}>
          DANGER ZONE
        </Text>
        <View style={[styles.group, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: errBg }]}>
              <Trash2 size={17} color={errFg} strokeWidth={2.1} />
            </View>
            <View style={styles.rowMeta}>
              <Text style={[styles.rowTitle, { color: palette.text, fontSize: size(14) }]}>
                Reset vault
              </Text>
              <Text style={[styles.rowSub, { color: palette.muted, fontSize: size(12) }]}>
                Delete all local data on this device
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={onResetVault}
              style={({ pressed }) => [styles.resetBtn, { backgroundColor: errBg }, pressed && styles.pressed]}
            >
              <Text style={[styles.resetText, { color: errFg, fontSize: size(12) }]}>
                Reset
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 18 },
  backupHero: { backgroundColor: '#2B0D4F', borderRadius: 22, padding: 16, gap: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIcon: {
    width: 42, height: 42, borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center',
  },
  heroCopy: { flex: 1, gap: 2 },
  heroTitle: { color: '#FFFFFF', fontWeight: '800', letterSpacing: -0.2 },
  heroSub: { color: 'rgba(255,255,255,0.72)', fontWeight: '500', lineHeight: 16 },
  heroBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    minHeight: 46, borderRadius: 13, backgroundColor: '#FFFFFF',
  },
  heroBtnText: { color: '#2B0D4F', fontWeight: '800' },
  section: { gap: 8 },
  eyebrow: { fontWeight: '700', letterSpacing: 0.7, paddingHorizontal: 2 },
  group: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 62 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  iconBox: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowMeta: { flex: 1, gap: 1 },
  rowTitle: { fontWeight: '700' },
  rowSub: { fontWeight: '500' },
  notice: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  noticeText: { fontWeight: '600', lineHeight: 16 },
  resetBtn: { paddingHorizontal: 14, minHeight: 34, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  resetText: { fontWeight: '800' },
  pressed: { opacity: 0.74 },
});
