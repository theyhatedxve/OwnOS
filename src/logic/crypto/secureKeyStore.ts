import * as SecureStore from 'expo-secure-store';
import type { WrappedKeyEnvelope } from './keyDerivation';

export type StoredRecovery = (
  | { question: string }
  | { questions: string[] }
) & { wrappedKey: WrappedKeyEnvelope };

export type PasswordEnvelope = WrappedKeyEnvelope & {
  recovery?: StoredRecovery;
};

const RETRY_KEY = 'ownos_recovery_retry';
const PASSWORD_ENVELOPE_KEY = 'ownos_pwd_envelope_v1';
const BIOMETRIC_DB_KEY = 'ownos_bio_dbkey_v1';
const BIOMETRIC_FLAG_KEY = 'ownos_bio_enabled_v1';

const BASE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export async function savePasswordEnvelope(
  envelope: PasswordEnvelope
): Promise<void> {
  await SecureStore.setItemAsync(
    PASSWORD_ENVELOPE_KEY,
    JSON.stringify(envelope),
    BASE_STORE_OPTIONS
  );
}

export async function loadPasswordEnvelope(): Promise<PasswordEnvelope | null> {
  const raw = await SecureStore.getItemAsync(
    PASSWORD_ENVELOPE_KEY,
    BASE_STORE_OPTIONS
  );
  if (!raw) return null;

  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || !parsed.ciphertextHex) {
    return null;
  }

  return parsed as PasswordEnvelope;
}

export async function saveBiometricDatabaseKey(dbKeyHex: string): Promise<void> {
  await SecureStore.setItemAsync(BIOMETRIC_DB_KEY, dbKeyHex, {
    ...BASE_STORE_OPTIONS,
    requireAuthentication: true,
    authenticationPrompt: 'Unlock OwnOS',
  });
  await SecureStore.setItemAsync(BIOMETRIC_FLAG_KEY, '1', BASE_STORE_OPTIONS);
}

export async function loadBiometricDatabaseKey(): Promise<string | null> {
  return SecureStore.getItemAsync(BIOMETRIC_DB_KEY, {
    ...BASE_STORE_OPTIONS,
    requireAuthentication: true,
    authenticationPrompt: 'Unlock OwnOS',
  });
}

export async function clearBiometricDatabaseKey(): Promise<void> {
  await SecureStore.deleteItemAsync(BIOMETRIC_DB_KEY, BASE_STORE_OPTIONS);
  await SecureStore.deleteItemAsync(BIOMETRIC_FLAG_KEY, BASE_STORE_OPTIONS);
}

export async function readRecoveryAttempts(): Promise<{ count: number; until: number }> {
  const previous = await SecureStore.getItemAsync(RETRY_KEY, BASE_STORE_OPTIONS);
  return previous ? JSON.parse(previous) : { count: 0, until: 0 };
}

export async function saveRecoveryAttempts(count: number, until: number) {
  await SecureStore.setItemAsync(
    RETRY_KEY,
    JSON.stringify({ count, until }),
    BASE_STORE_OPTIONS
  );
}

export async function clearRecoveryAttempts() {
  await SecureStore.deleteItemAsync(RETRY_KEY, BASE_STORE_OPTIONS);
}

export async function clearPasswordEnvelope(): Promise<void> {
  await clearRecoveryAttempts();
  await SecureStore.deleteItemAsync(PASSWORD_ENVELOPE_KEY, BASE_STORE_OPTIONS);
}

export async function isBiometricUnlockEnabled(): Promise<boolean> {
  const flag = await SecureStore.getItemAsync(
    BIOMETRIC_FLAG_KEY,
    BASE_STORE_OPTIONS
  );
  return flag === '1';
}
