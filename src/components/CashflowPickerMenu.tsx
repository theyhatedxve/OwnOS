import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';

export type CashflowPickerOption = {
  id: string;
  label: string;
  subtitle?: string;
  badgeText: string;
};

export const CURRENCY_OPTIONS: CashflowPickerOption[] = [
  { id: 'PHP', label: 'PHP', subtitle: 'Philippine Peso', badgeText: '₱' },
  { id: 'USD', label: 'USD', subtitle: 'US Dollar', badgeText: '$' },
  { id: 'EUR', label: 'EUR', subtitle: 'Euro', badgeText: '€' },
];

export function currencySymbol(code: string): string {
  return CURRENCY_OPTIONS.find((c) => c.id === code)?.badgeText ?? code;
}

export type CashflowPickerMenuProps = {
  visible: boolean;
  title: string;
  options: CashflowPickerOption[];
  selectedId: string;
  accentColor: string;
  onSelect: (id: string) => void;
  onClose: () => void;
};

export function CashflowPickerMenu({
  visible,
  title,
  options,
  selectedId,
  accentColor,
  onSelect,
  onClose,
}: CashflowPickerMenuProps) {
  const { palette, isDark, preferences } = usePreferences();
  const groupBg = isDark ? '#1A1328' : '#F4F0FA';
  const activeBg = isDark ? '#251B3B' : '#EFE7FC';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
          onPress={() => undefined}
        >
          <View
            style={[styles.handle, { backgroundColor: palette.border }]}
          />
          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                { color: palette.text, fontSize: size(16) },
              ]}
            >
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Close ${title}`}
              hitSlop={8}
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: groupBg }]}
            >
              <AppIcon name="x" size={16} color={palette.muted} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.listScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.card, { backgroundColor: groupBg }]}>
              {options.map((opt, idx) => {
                const active = opt.id === selectedId;
                return (
                  <View key={opt.id}>
                    {idx > 0 ? (
                      <View
                        style={[
                          styles.divider,
                          { borderTopColor: palette.border },
                        ]}
                      />
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        onSelect(opt.id);
                        onClose();
                      }}
                      style={({ pressed }) => [
                        styles.row,
                        active && { backgroundColor: activeBg },
                        pressed && styles.pressed,
                      ]}
                    >
                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor: active
                              ? `${accentColor}22`
                              : palette.surface,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            {
                              color: active ? accentColor : palette.text,
                              fontSize: size(14),
                            },
                          ]}
                        >
                          {opt.badgeText}
                        </Text>
                      </View>
                      <View style={styles.meta}>
                        <Text
                          style={[
                            styles.label,
                            { color: palette.text, fontSize: size(14) },
                            active && styles.labelActive,
                          ]}
                          numberOfLines={1}
                        >
                          {opt.label}
                        </Text>
                        {opt.subtitle ? (
                          <Text
                            style={[
                              styles.subtitle,
                              { color: palette.muted, fontSize: size(12) },
                            ]}
                            numberOfLines={1}
                          >
                            {opt.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      {active ? (
                        <AppIcon
                          name="check"
                          size={18}
                          color={accentColor}
                          strokeWidth={2.4}
                        />
                      ) : null}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(19, 10, 34, 0.5)',
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
  sheet: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    maxHeight: '65%',
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  title: { fontWeight: '800' },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listScroll: { flexGrow: 0 },
  card: { borderRadius: 16, overflow: 'hidden' },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, marginLeft: 56 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  badge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontWeight: '800' },
  meta: { flex: 1, gap: 1 },
  label: { fontWeight: '600' },
  labelActive: { fontWeight: '800' },
  subtitle: { fontWeight: '500' },
  pressed: { opacity: 0.72 },
});
