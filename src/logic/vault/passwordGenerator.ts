import * as Crypto from 'expo-crypto';

import { fail, ok, type ActionResult } from '../utils/result';

export type PasswordGeneratorOptions = {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
};

export const MIN_GENERATED_LENGTH = 8;
export const MAX_GENERATED_LENGTH = 64;

const UPPERCASE = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*-_=+?';

// Unbiased random integer in [0, maxExclusive) using rejection sampling over CSPRNG bytes.
async function randomIndex(maxExclusive: number): Promise<number> {
  const limit = 256 - (256 % maxExclusive);
  while (true) {
    const bytes = await Crypto.getRandomBytesAsync(16);
    for (let i = 0; i < bytes.length; i += 1) {
      const value = bytes[i];
      if (value !== undefined && value < limit) {
        return value % maxExclusive;
      }
    }
  }
}

export async function generateSecurePassword(
  options: PasswordGeneratorOptions
): Promise<ActionResult<string>> {
  if (
    !Number.isSafeInteger(options.length) ||
    options.length < MIN_GENERATED_LENGTH ||
    options.length > MAX_GENERATED_LENGTH
  ) {
    return fail(
      `Password length must be between ${MIN_GENERATED_LENGTH} and ${MAX_GENERATED_LENGTH}.`
    );
  }

  const pools: string[] = [];
  if (options.uppercase) pools.push(UPPERCASE);
  if (options.lowercase) pools.push(LOWERCASE);
  if (options.digits) pools.push(DIGITS);
  if (options.symbols) pools.push(SYMBOLS);

  if (pools.length === 0) {
    return fail('Enable at least one character type.');
  }

  const combined = pools.join('');
  const chars: string[] = [];

  // Guarantee at least one character from each enabled class.
  for (const pool of pools) {
    const idx = await randomIndex(pool.length);
    chars.push(pool[idx] ?? pool[0] ?? '');
  }

  while (chars.length < options.length) {
    const idx = await randomIndex(combined.length);
    chars.push(combined[idx] ?? combined[0] ?? '');
  }

  // Unbiased Fisher-Yates shuffle.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = await randomIndex(i + 1);
    const temp = chars[i];
    chars[i] = chars[j] ?? '';
    chars[j] = temp ?? '';
  }

  return ok(chars.join(''));
}
