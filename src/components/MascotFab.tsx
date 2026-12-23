import { Image, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePreferences } from '../context/PreferencesContext';
import { MASCOT_CONFIG, MASCOT_IMAGES } from '../logic/mascot/mascotConfig';
import type { MascotMood } from '../logic/mascot/mascotTypes';
import { getMascotStyles } from '../styles/mascot.styles';

type MascotFabProps = {
  mood: MascotMood;
  onPress: () => void;
};

export function MascotFab({ mood, onPress }: MascotFabProps) {
  const { palette, preferences } = usePreferences();
  const insets = useSafeAreaInsets();
  const styles = getMascotStyles(palette, preferences.largeText, insets.bottom);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${MASCOT_CONFIG.name}`}
      accessibilityHint={mood === 'thinking' ? 'Thinking' : 'Tap to chat'}
      onPress={onPress}
      style={({ pressed }) => [
        styles.peekButton,
        pressed && !preferences.reduceMotion && styles.peekButtonPressed,
      ]}
    >
      <Image
        source={MASCOT_IMAGES.peekRight}
        resizeMode="contain"
        style={styles.peekImage}
      />
    </Pressable>
  );
}
