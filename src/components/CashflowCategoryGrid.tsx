import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import { scaleFontSize } from '../styles/theme';
import { AppIcon } from './AppIcon';
import { CategoryIcon, getCategoryColor } from './financeIcons';

export type CashflowCategoryGridProps = {
  categories: readonly string[];
  selected: string;
  isIncome: boolean;
  onSelect: (category: string) => void;
};

export function CashflowCategoryGrid({
  categories,
  selected,
  isIncome,
  onSelect,
}: CashflowCategoryGridProps) {
  const { palette, isDark, preferences } = usePreferences();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? categories : categories.slice(0, 8);
  const tileBg = isDark ? '#1A1328' : '#F4F0FA';
  const activeBg = isIncome
    ? isDark
      ? '#163024'
      : '#E6F7ED'
    : isDark
      ? '#361A26'
      : '#FFE8EC';
  const activeBorder = isIncome ? '#16A34A' : '#E11D48';
  const size = (v: number) => scaleFontSize(v, preferences.largeText);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text
          style={[styles.heading, { color: palette.muted, fontSize: size(11) }]}
        >
          CATEGORY
        </Text>
        {categories.length > 8 ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setExpanded((prev) => !prev)}
            style={styles.toggleBtn}
          >
            <Text
              style={[
                styles.toggleText,
                { color: isIncome ? '#16A34A' : '#E11D48', fontSize: size(12) },
              ]}
            >
              {expanded ? 'Show less' : 'View all'}
            </Text>
            <AppIcon
              name={expanded ? 'chevron-down' : 'chevron-right'}
              size={14}
              color={isIncome ? '#16A34A' : '#E11D48'}
            />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.grid}>
        {visible.map((cat, idx) => {
          const active = selected === cat;
          const iconColor = getCategoryColor(cat, idx);
          return (
            <Pressable
              key={cat}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(cat)}
              style={({ pressed }) => [
                styles.tile,
                {
                  backgroundColor: active ? activeBg : tileBg,
                  borderColor: active ? activeBorder : 'transparent',
                },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[styles.iconWrap, { backgroundColor: `${iconColor}1F` }]}
              >
                <CategoryIcon name={cat} size={13} color={iconColor} />
              </View>
              <Text
                style={[
                  styles.label,
                  { color: palette.text, fontSize: size(12) },
                  active && styles.labelActive,
                ]}
                numberOfLines={1}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  heading: {
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  toggleText: { fontWeight: '700' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: '500' },
  labelActive: { fontWeight: '700' },
  pressed: { opacity: 0.72 },
});
