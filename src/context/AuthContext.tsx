import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import {
  canUseBiometrics,
  disableBiometricUnlock,
  enableBiometricUnlock,
  hasCompletedAuthSetup,
  isBiometricUnlockEnabled,
  isSessionUnlocked,
  lockSession,
  resetAppData,
  setupMasterPassword,
  unlockWithBiometrics,
  unlockWithPassword,
} from '../logic/auth/authService';
import type { SecurityQuestion } from '../logic/auth/passwordRecovery';
import { shouldLockAfterBackground } from '../logic/auth/lockPolicy';
import { reconcileRemindersOnUnlock } from '../logic/notifications/reconcileOnUnlock';
import { ok, type ActionResult } from '../logic/utils/result';

export type AuthStatus = 'loading' | 'needs_setup' | 'locked' | 'unlocked';

export type AuthContextValue = {
  status: AuthStatus;
  isPrivacyMasked: boolean;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  setupPassword: (
    password: string,
    optInBiometrics: boolean,
    questions: SecurityQuestion[]
  ) => Promise<ActionResult<void>>;
  unlockPassword: (password: string) => Promise<ActionResult<void>>;
  unlockBiometrics: () => Promise<ActionResult<void>>;
  toggleBiometrics: (enable: boolean) => Promise<ActionResult<void>>;
  lockNow: () => Promise<void>;
  resetApp: () => Promise<ActionResult<void>>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [isPrivacyMasked, setIsPrivacyMasked] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  async function refreshBiometricFlags() {
    const available = await canUseBiometrics();
    const enabled = await isBiometricUnlockEnabled();
    setBiometricAvailable(available);
    setBiometricEnabled(available && enabled);
  }

  // Check initial setup state once when the app mounts.
  useEffect(() => {
    let isMounted = true;

    async function loadInitialAuth() {
      const setupDone = await hasCompletedAuthSetup();
      await refreshBiometricFlags();

      if (isMounted) {
        setStatus(setupDone ? 'locked' : 'needs_setup');
      }
    }

    loadInitialAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  // Reconcile pending local reminders & missed doses whenever the session unlocks.
  useEffect(() => {
    if (status === 'unlocked') {
      void reconcileRemindersOnUnlock();
    }
  }, [status]);

  // Mask the screen in the app switcher and lock after 60 seconds in background.
  useEffect(() => {
    let backgroundedAt: number | null = null;

    const handleAppStateChange = async (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        setIsPrivacyMasked(true);
        if (nextState === 'background' && backgroundedAt === null) {
          backgroundedAt = Date.now();
        }
        return;
      }

      if (nextState === 'active') {
        const lastBackgroundTime = backgroundedAt;
        backgroundedAt = null;
        setIsPrivacyMasked(false);

        if (
          isSessionUnlocked() &&
          shouldLockAfterBackground(lastBackgroundTime, Date.now())
        ) {
          await lockSession();
          setStatus('locked');
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, []);

  async function setupPassword(
    password: string,
    optInBiometrics: boolean,
    questions: SecurityQuestion[]
  ): Promise<ActionResult<void>> {
    const result = await setupMasterPassword(password, questions);
    if (!result.ok) return result;

    if (optInBiometrics) {
      const bioResult = await enableBiometricUnlock();
      setBiometricEnabled(bioResult.ok);
    } else {
      setBiometricEnabled(false);
    }

    setStatus('unlocked');
    return result;
  }

  async function unlockPassword(password: string): Promise<ActionResult<void>> {
    const result = await unlockWithPassword(password);
    if (result.ok) {
      await refreshBiometricFlags();
      setStatus('unlocked');
    }
    return result;
  }

  async function unlockBiometrics(): Promise<ActionResult<void>> {
    const result = await unlockWithBiometrics();
    if (result.ok) {
      setStatus('unlocked');
    }
    return result;
  }

  async function toggleBiometrics(enable: boolean): Promise<ActionResult<void>> {
    if (enable) {
      const result = await enableBiometricUnlock();
      if (result.ok) setBiometricEnabled(true);
      return result;
    }

    await disableBiometricUnlock();
    setBiometricEnabled(false);
    return ok();
  }

  async function lockNow(): Promise<void> {
    await lockSession();
    setStatus('locked');
  }

  async function resetApp(): Promise<ActionResult<void>> {
    const result = await resetAppData();
    if (!result.ok) return result;
    setBiometricEnabled(false);
    setStatus('needs_setup');
    return ok();
  }

  return (
    <AuthContext.Provider
      value={{
        status,
        isPrivacyMasked,
        biometricAvailable,
        biometricEnabled,
        setupPassword,
        unlockPassword,
        unlockBiometrics,
        toggleBiometrics,
        lockNow,
        resetApp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
