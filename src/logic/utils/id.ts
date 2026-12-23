import * as Crypto from 'expo-crypto';

export function createRecordId(): string {
  return Crypto.randomUUID();
}

export function formatShortDate(timestampMs: number): string {
  const date = new Date(timestampMs);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
