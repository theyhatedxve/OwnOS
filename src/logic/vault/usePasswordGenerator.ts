import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NativeModules, Share } from 'react-native';

import {
  generateSecurePassword,
  MAX_GENERATED_LENGTH,
  MIN_GENERATED_LENGTH,
  type PasswordGeneratorOptions,
} from './passwordGenerator';

export type PasswordStrength = {
  label: 'Weak' | 'Fair' | 'Good' | 'Strong' | 'Excellent';
  ratio: number;
  tone: 'danger' | 'amber' | 'blue' | 'emerald' | 'purple';
  entropyBits: number;
};

export function evaluatePasswordStrength(
  options: PasswordGeneratorOptions
): PasswordStrength {
  let poolSize = 0;
  if (options.uppercase) poolSize += 24;
  if (options.lowercase) poolSize += 25;
  if (options.digits) poolSize += 8;
  if (options.symbols) poolSize += 13;

  const entropyBits =
    poolSize > 0 ? Math.round(options.length * Math.log2(poolSize)) : 0;

  if (entropyBits >= 100) {
    return { label: 'Excellent', ratio: 1, tone: 'purple', entropyBits };
  }
  if (entropyBits >= 75) {
    return { label: 'Strong', ratio: 0.82, tone: 'emerald', entropyBits };
  }
  if (entropyBits >= 56) {
    return { label: 'Good', ratio: 0.62, tone: 'blue', entropyBits };
  }
  if (entropyBits >= 40) {
    return { label: 'Fair', ratio: 0.4, tone: 'amber', entropyBits };
  }
  return { label: 'Weak', ratio: 0.22, tone: 'danger', entropyBits };
}

export function usePasswordGenerator() {
  const [length, setLength] = useState(20);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);

  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options: PasswordGeneratorOptions = useMemo(
    () => ({ length, uppercase, lowercase, digits, symbols }),
    [length, uppercase, lowercase, digits, symbols]
  );

  const strength = useMemo(() => evaluatePasswordStrength(options), [options]);

  const regenerate = useCallback(async () => {
    const res = await generateSecurePassword(options);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    setPassword(res.data);
    setCopied(false);
  }, [options]);

  useEffect(() => {
    const t = setTimeout(() => {
      void regenerate();
    }, 0);
    return () => clearTimeout(t);
  }, [regenerate]);

  function clampLength(next: number) {
    const clamped = Math.max(
      MIN_GENERATED_LENGTH,
      Math.min(MAX_GENERATED_LENGTH, Math.round(next))
    );
    setLength(clamped);
  }

  function safeToggle(
    current: boolean,
    setter: (v: boolean) => void
  ) {
    const enabledCount =
      Number(uppercase) + Number(lowercase) + Number(digits) + Number(symbols);
    if (current && enabledCount <= 1) {
      setError('Keep at least one character type enabled.');
      return;
    }
    setError(null);
    setter(!current);
  }

  async function copyPassword() {
    if (!password) return;
    try {
      const nativeClip =
        NativeModules.RNCClipboard ?? NativeModules.Clipboard ?? null;
      if (nativeClip && typeof nativeClip.setString === 'function') {
        nativeClip.setString(password);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(password);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
      await Share.share({ message: password });
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy password.');
    }
  }

  function useInNewCredential() {
    if (!password) return;
    router.push({
      pathname: '/vault',
      params: { generatedPassword: password },
    });
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  return {
    length,
    setLength: clampLength,
    uppercase,
    toggleUppercase: () => safeToggle(uppercase, setUppercase),
    lowercase,
    toggleLowercase: () => safeToggle(lowercase, setLowercase),
    digits,
    toggleDigits: () => safeToggle(digits, setDigits),
    symbols,
    toggleSymbols: () => safeToggle(symbols, setSymbols),
    password,
    strength,
    copied,
    error,
    regenerate,
    copyPassword,
    useInNewCredential,
    goBack,
  };
}
