import { router, useSegments } from 'expo-router';
import { useEffect } from 'react';
import type { AuthStatus } from '../../context/AuthContext';

// Keep the user on the right route when the app is locked, unlocked, or needs setup.
export function useAuthRedirect(status: AuthStatus) {
  const segments = useSegments();

  useEffect(() => {
    if (status === 'loading') return;

    const routeSegments: readonly string[] = segments;
    const inAuthGroup = routeSegments[0] === '(auth)';
    const authScreen = routeSegments[1];

    if (status === 'needs_setup') {
      if (!inAuthGroup || authScreen !== 'setup') {
        router.replace('/(auth)/setup');
      }
      return;
    }

    if (status === 'locked') {
      if (!inAuthGroup || authScreen !== 'unlock') {
        router.replace('/(auth)/unlock');
      }
      return;
    }

    if (status === 'unlocked' && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [status, segments]);
}
