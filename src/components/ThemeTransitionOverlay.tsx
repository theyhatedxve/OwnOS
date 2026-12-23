import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { darkColors, lightColors } from '../styles/theme';

const LIGHT_VEIL = lightColors.background;
const DARK_VEIL = darkColors.background;

export function ThemeTransitionOverlay({
  isDark,
  reduceMotion,
}: {
  isDark: boolean;
  reduceMotion: boolean;
}) {
  const prevRef = useRef(isDark);
  const [progress] = useState(() => new Animated.Value(0));
  const [animating, setAnimating] = useState(false);
  const [veilColor, setVeilColor] = useState(LIGHT_VEIL);

  useEffect(() => {
    if (prevRef.current === isDark) return;
    const outgoingColor = prevRef.current ? DARK_VEIL : LIGHT_VEIL;
    prevRef.current = isDark;

    if (reduceMotion) return;

    setVeilColor(outgoingColor);
    setAnimating(true);
    progress.setValue(0);

    Animated.timing(progress, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setAnimating(false);
    });
  }, [isDark, reduceMotion, progress]);

  if (!animating) return null;

  const opacity = progress.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0.85, 0.55, 0],
  });
  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.03],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.veil,
        {
          backgroundColor: veilColor,
          opacity,
          transform: [{ scale }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  veil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9999,
  },
});
