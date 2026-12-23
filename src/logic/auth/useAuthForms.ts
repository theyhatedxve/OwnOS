import * as FileSystem from 'expo-file-system/legacy';
import { useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import {
  DEFAULT_APP_PREFERENCES,
  saveAppPreferences,
} from '../settings/settingsRepository';
import type { SecurityQuestion } from './passwordRecovery';
import { MIN_PASSWORD_LENGTH } from './authService';

export type SetupStep = 'profile' | 'password' | 'question';

export function computeProfileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TI';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getPasswordStrength(password: string): {
  score: number;
  label: string;
} {
  if (!password) return { score: 0, label: 'At least 8 characters' };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { score: 1, label: 'Too short' };
  }
  let score = 2;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password) && /[\d\W]/.test(password)) {
    score += 1;
  }
  const labels = ['', 'Too short', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[score] ?? 'Strong' };
}

// Keep onboarding secrets in memory until the last step.
export function useSetupPasswordForm() {
  const { biometricAvailable, setupPassword } = useAuth();
  const { reloadPreferences } = usePreferences();

  const [step, setStep] = useState<SetupStep>('profile');
  const [displayName, setDisplayNameValue] = useState('');
  const [avatarColor, setAvatarColor] = useState('#7525D8');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const [password, setPasswordValue] = useState('');
  const [confirmPassword, setConfirmPasswordValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [enableBio, setEnableBio] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function setDisplayName(value: string) {
    setDisplayNameValue(value);
    if (nameError) setNameError(null);
    if (errorMessage) setErrorMessage(null);
  }

  function setPassword(value: string) {
    setPasswordValue(value);
    if (passwordError) setPasswordError(null);
    if (errorMessage) setErrorMessage(null);
  }

  function setConfirmPassword(value: string) {
    setConfirmPasswordValue(value);
    if (confirmError) setConfirmError(null);
    if (errorMessage) setErrorMessage(null);
  }

  function handleContinueToPassword() {
    const clean = displayName.trim();
    if (!clean) {
      setNameError('Enter your name so OwnOS can personalize your space.');
      return;
    }
    setNameError(null);
    setErrorMessage(null);
    setStep('password');
  }

  async function handlePickPhoto() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const ImagePicker = require('expo-image-picker') as {
        requestMediaLibraryPermissionsAsync: () => Promise<{ granted: boolean }>;
        launchImageLibraryAsync: (opts: {
          mediaTypes?: string[];
          allowsEditing?: boolean;
          aspect?: [number, number];
          quality?: number;
        }) => Promise<{ canceled: boolean; assets?: { uri: string }[] }>;
      };
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setErrorMessage('Allow photo permission to choose a profile picture.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const src = res.assets[0].uri;
      let saved = src;
      if (FileSystem.documentDirectory) {
        const dest = `${FileSystem.documentDirectory}profile-avatar-${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: src, to: dest });
        saved = dest;
      }
      setAvatarUri(saved);
      setErrorMessage(null);
    } catch {
      setErrorMessage('Photo picker requires expo-image-picker in the build.');
    }
  }

  function continueToQuestion() {
    if (isLoading) return;
    setPasswordError(null);
    setConfirmError(null);
    setErrorMessage(null);

    if (password.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`Enter at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    if (password !== confirmPassword) {
      setConfirmError('Passwords don’t match. Re-enter your password.');
      return;
    }

    setShowPassword(false);
    setStep('question');
  }

  async function handleSubmit(questions: SecurityQuestion[]) {
    if (isLoading) return;
    setErrorMessage(null);
    setIsLoading(true);
    const result = await setupPassword(password, enableBio, questions);

    if (!result.ok) {
      setIsLoading(false);
      setErrorMessage(result.error);
      return;
    }

    const cleanName = displayName.trim() || DEFAULT_APP_PREFERENCES.displayName;
    await saveAppPreferences({
      ...DEFAULT_APP_PREFERENCES,
      displayName: cleanName,
      avatarColor,
      avatarInitials: computeProfileInitials(cleanName),
      avatarUri,
    });
    await reloadPreferences();

    setIsLoading(false);
    setPasswordValue('');
    setConfirmPasswordValue('');
  }

  return {
    step,
    setStep,
    displayName,
    setDisplayName,
    avatarColor,
    setAvatarColor,
    avatarUri,
    clearAvatarUri: () => setAvatarUri(null),
    nameError,
    handlePickPhoto,
    handleContinueToPassword,
    biometricAvailable,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    toggleShowPassword: () => setShowPassword((prev) => !prev),
    enableBio,
    setEnableBio,
    isLoading,
    passwordError,
    confirmError,
    errorMessage,
    continueToQuestion,
    handleSubmit,
  };
}

// Form state and actions for unlocking the app.
export function useUnlockForm() {
  const { biometricEnabled, unlockBiometrics, unlockPassword } = useAuth();
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handlePasswordUnlock() {
    if (isLoading) return;

    if (!password) {
      setErrorMessage('Enter your password to unlock.');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);
    const result = await unlockPassword(password);
    setIsLoading(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    setPassword('');
  }

  async function handleBiometricUnlock() {
    if (isLoading) return;

    setErrorMessage(null);
    setIsLoading(true);
    const result = await unlockBiometrics();
    setIsLoading(false);

    if (!result.ok) {
      setErrorMessage(result.error);
    }
  }

  return {
    biometricEnabled,
    password,
    setPassword,
    isLoading,
    errorMessage,
    clearError: () => setErrorMessage(null),
    handlePasswordUnlock,
    handleBiometricUnlock,
  };
}
