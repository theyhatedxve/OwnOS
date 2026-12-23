import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo } from 'react-native';

import { ThemeTransitionOverlay } from '../components/ThemeTransitionOverlay';

import {
  DEFAULT_APP_PREFERENCES,
  loadAppPreferences,
  saveAppPreferences,
  type AppPreferences,
} from '../logic/settings/settingsRepository';
import {
  getThemeColors,
  type ThemeColors,
  type ThemeMode,
} from '../styles/theme';
import { useAuth } from './AuthContext';

export type PreferencesContextValue = {
  preferences: AppPreferences;
  palette: ThemeColors;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setLargeText: (enabled: boolean) => Promise<void>;
  setReduceMotion: (enabled: boolean) => Promise<void>;
  setMaskNotifications: (enabled: boolean) => Promise<void>;
  updatePreferences: (partial: Partial<AppPreferences>) => Promise<void>;
  reloadPreferences: () => Promise<void>;
};

export const PreferencesContext = createContext<PreferencesContextValue | null>(
  null
);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const [preferences, setPreferences] = useState<AppPreferences>(
    DEFAULT_APP_PREFERENCES
  );

  // Check OS reduced-motion setting as a helpful initial default.
  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((osReduceMotion) => {
        if (isMounted && osReduceMotion) {
          setPreferences((current) => ({
            ...current,
            reduceMotion: true,
          }));
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  // Load saved preferences from encrypted SQLite whenever the session unlocks.
  useEffect(() => {
    if (status !== 'unlocked') return;

    let isMounted = true;

    async function loadSaved() {
      const saved = await loadAppPreferences();
      if (isMounted) {
        setPreferences(saved);
      }
    }

    loadSaved();

    return () => {
      isMounted = false;
    };
  }, [status]);

  async function updatePreferences(partial: Partial<AppPreferences>) {
    const next: AppPreferences = {
      ...preferences,
      ...partial,
    };
    setPreferences(next);
    await saveAppPreferences(next);
  }

  async function reloadPreferences() {
    const saved = await loadAppPreferences();
    setPreferences(saved);
  }

  const isDark = preferences.themeMode === 'dark';
  const palette = getThemeColors(
    preferences.themeMode,
    preferences.accentColor
  );

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        palette,
        isDark,
        setThemeMode: (themeMode) => updatePreferences({ themeMode }),
        setLargeText: (largeText) =>
          updatePreferences({
            largeText,
            fontSize: largeText ? 'large' : 'medium',
          }),
        setReduceMotion: (reduceMotion) => updatePreferences({ reduceMotion }),
        setMaskNotifications: (maskNotifications) =>
          updatePreferences({ maskNotifications }),
        updatePreferences,
        reloadPreferences,
      }}
    >
      {children}
      <ThemeTransitionOverlay
        isDark={isDark}
        reduceMotion={preferences.reduceMotion}
      />
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error('usePreferences must be used inside PreferencesProvider.');
  }
  return context;
}
