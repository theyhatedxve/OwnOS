import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type DimensionValue,
  type ViewStyle,
} from 'react-native';

import { usePreferences } from '../context/PreferencesContext';

export function SkeletonBox({
  width = '100%',
  height = 14,
  borderRadius = 8,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}) {
  const { isDark, preferences } = usePreferences();
  const [pulse] = useState(() => new Animated.Value(preferences.reduceMotion ? 0.75 : 0.45));
  const bg = isDark ? '#261C3B' : '#EAE2F8';

  useEffect(() => {
    if (preferences.reduceMotion) {
      pulse.setValue(0.75);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 680,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.42,
          duration: 680,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [preferences.reduceMotion, pulse]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius, backgroundColor: bg, opacity: pulse },
        style,
      ]}
    />
  );
}

export function SkeletonListCard({ rows = 4 }: { rows?: number }) {
  const { palette } = usePreferences();
  return (
    <View
      accessibilityLabel="Loading"
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.border },
      ]}
    >
      {Array.from({ length: rows }).map((_, idx) => (
        <View key={idx}>
          {idx > 0 ? (
            <View style={[styles.divider, { borderTopColor: palette.border }]} />
          ) : null}
          <View style={styles.row}>
            <SkeletonBox width={36} height={36} borderRadius={11} />
            <View style={styles.rowBody}>
              <SkeletonBox width="58%" height={13} borderRadius={6} />
              <SkeletonBox width="36%" height={10} borderRadius={5} />
            </View>
            <SkeletonBox width={42} height={14} borderRadius={7} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  const { palette } = usePreferences();
  return (
    <View accessibilityLabel="Loading" style={styles.grid}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.gridCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <SkeletonBox width={38} height={38} borderRadius={11} />
          <View style={styles.gridBody}>
            <SkeletonBox width="70%" height={13} borderRadius={6} />
            <SkeletonBox width="45%" height={10} borderRadius={5} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowBody: {
    flex: 1,
    gap: 7,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridCard: {
    width: '48.4%',
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 15,
    gap: 14,
  },
  gridBody: {
    gap: 7,
  },
});
