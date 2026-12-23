import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Animated, Image, View } from 'react-native';

import { splashStyles as styles } from '../styles/splash.styles';

const SPLASH_IMAGE = require('../../assets/OwnOS/on-dark/OwnOS-stacked.png');

type SplashScreenProps = {
  reduceMotion?: boolean;
  asOverlay?: boolean;
};

export function SplashScreen({
  reduceMotion = false,
  asOverlay = false,
}: SplashScreenProps) {
  const [opacity] = useState(
    () => new Animated.Value(reduceMotion || asOverlay ? 1 : 0.85)
  );

  useEffect(() => {
    if (reduceMotion || asOverlay) {
      opacity.setValue(1);
      return;
    }

    const anim = Animated.timing(opacity, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [asOverlay, opacity, reduceMotion]);

  return (
    <View
      style={[styles.container, asOverlay && styles.overlayContainer]}
      pointerEvents={asOverlay ? 'none' : 'auto'}
      accessible
      accessibilityLabel="OwnOS"
    >
      <StatusBar style="light" />
      <Animated.View style={[styles.imageWrap, { opacity }]}>
        <Image
          source={SPLASH_IMAGE}
          style={styles.image}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
    </View>
  );
}
