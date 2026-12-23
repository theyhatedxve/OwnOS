import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useAuthRedirect } from '../logic/auth/useAuthRedirect';
import { useSplashVisibility } from '../logic/auth/useSplashVisibility';
import { SplashScreen } from '../screens/SplashScreen';
import { MascotOverlay } from './MascotOverlay';

export function AuthGate() {
  const { status, isPrivacyMasked } = useAuth();
  const { isDark, palette, preferences } = usePreferences();
  const showSplash = useSplashVisibility(status, preferences.reduceMotion);
  useAuthRedirect(status);

  if (showSplash) {
    return <SplashScreen reduceMotion={preferences.reduceMotion} />;
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: preferences.reduceMotion ? 'none' : 'fade_from_bottom',
          animationDuration: 240,
          contentStyle: { backgroundColor: palette.background },
        }}
      />
      {status === 'unlocked' && !isPrivacyMasked ? <MascotOverlay /> : null}
      {isPrivacyMasked ? (
        <SplashScreen reduceMotion asOverlay />
      ) : null}
    </>
  );
}
