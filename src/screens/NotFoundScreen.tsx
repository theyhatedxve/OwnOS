import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { errorBoundaryStyles as styles } from '../styles/components.styles';

export function NotFoundScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View accessibilityRole="alert">
        <Text style={styles.title}>Page not found</Text>
        <Text style={styles.message}>
          That link does not match a screen in OwnOS.
        </Text>
      </View>
      <AppButton title="Go to Home" onPress={() => router.replace('/(tabs)')} />
    </SafeAreaView>
  );
}
