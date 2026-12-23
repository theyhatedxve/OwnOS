import { useEffect, useState } from 'react';

import type { AuthStatus } from '../../context/AuthContext';

const MIN_SPLASH_MS = 1100;

// Keeps the branded splash visible while auth loads and for a brief smooth reveal on launch.
export function useSplashVisibility(
  authStatus: AuthStatus,
  reduceMotion: boolean
): boolean {
  const [minDelayDone, setMinDelayDone] = useState(reduceMotion);

  useEffect(() => {
    if (reduceMotion) return;

    const timer = setTimeout(() => {
      setMinDelayDone(true);
    }, MIN_SPLASH_MS);

    return () => clearTimeout(timer);
  }, [reduceMotion]);

  return authStatus === 'loading' || (!reduceMotion && !minDelayDone);
}
