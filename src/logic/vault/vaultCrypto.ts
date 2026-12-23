import { gcm } from '@noble/ciphers/aes.js';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import * as Crypto from 'expo-crypto';

import { deriveSessionVaultKey } from '../auth/authService';
import { fail, ok, type ActionResult } from '../utils/result';

export type VaultItemType = 'login' | 'secure_note' | 'card' | 'other';

export type VaultSecretPayload = {
  username?: string;
  secret: string;
  url?: string;
  notes?: string;
  tags?: string[];
  folderId?: string | null;
};

const NONCE_BYTES = 12;

function buildAad(id: string, itemType: VaultItemType, field: 'title' | 'payload'): Uint8Array {
  return utf8ToBytes(`ownos-vault:v1:${id}:${itemType}:${field}`);
}

// Encrypts title and payload with two distinct random 96-bit GCM nonces packed into one 24-byte nonce blob.
export async function encryptVaultRecord(params: {
  id: string;
  itemType: VaultItemType;
  title: string;
  payload: VaultSecretPayload;
}): Promise<
  ActionResult<{
    titleCiphertext: Uint8Array;
    payloadCiphertext: Uint8Array;
    combinedNonce: Uint8Array;
  }>
> {
  const key = deriveSessionVaultKey();
  if (!key) return fail('Unlock OwnOS first.');

  try {
    const titleNonce = await Crypto.getRandomBytesAsync(NONCE_BYTES);
    const payloadNonce = await Crypto.getRandomBytesAsync(NONCE_BYTES);

    const titleCiphertext = gcm(
      key,
      titleNonce,
      buildAad(params.id, params.itemType, 'title')
    ).encrypt(utf8ToBytes(params.title));

    const payloadCiphertext = gcm(
      key,
      payloadNonce,
      buildAad(params.id, params.itemType, 'payload')
    ).encrypt(utf8ToBytes(JSON.stringify(params.payload)));

    const combinedNonce = new Uint8Array(NONCE_BYTES * 2);
    combinedNonce.set(titleNonce, 0);
    combinedNonce.set(payloadNonce, NONCE_BYTES);

    return ok({ titleCiphertext, payloadCiphertext, combinedNonce });
  } catch {
    return fail('Could not encrypt vault record.');
  } finally {
    key.fill(0);
  }
}

export function decryptVaultTitle(params: {
  id: string;
  itemType: VaultItemType;
  titleCiphertext: Uint8Array;
  combinedNonce: Uint8Array;
}): ActionResult<string> {
  const key = deriveSessionVaultKey();
  if (!key) return fail('Unlock OwnOS first.');

  if (params.combinedNonce.byteLength < NONCE_BYTES) {
    key.fill(0);
    return fail('Corrupted vault nonce.');
  }

  try {
    const titleNonce = params.combinedNonce.slice(0, NONCE_BYTES);
    const plaintext = gcm(
      key,
      titleNonce,
      buildAad(params.id, params.itemType, 'title')
    ).decrypt(params.titleCiphertext);
    return ok(new TextDecoder().decode(plaintext));
  } catch {
    return fail('Could not decrypt vault title.');
  } finally {
    key.fill(0);
  }
}

export function decryptVaultPayload(params: {
  id: string;
  itemType: VaultItemType;
  payloadCiphertext: Uint8Array;
  combinedNonce: Uint8Array;
}): ActionResult<VaultSecretPayload> {
  const key = deriveSessionVaultKey();
  if (!key) return fail('Unlock OwnOS first.');

  if (params.combinedNonce.byteLength < NONCE_BYTES * 2) {
    key.fill(0);
    return fail('Corrupted vault nonce.');
  }

  try {
    const payloadNonce = params.combinedNonce.slice(NONCE_BYTES, NONCE_BYTES * 2);
    const plaintext = gcm(
      key,
      payloadNonce,
      buildAad(params.id, params.itemType, 'payload')
    ).decrypt(params.payloadCiphertext);
    const parsed = JSON.parse(new TextDecoder().decode(plaintext)) as VaultSecretPayload;
    if (!parsed || typeof parsed.secret !== 'string') {
      return fail('Corrupted vault payload.');
    }
    return ok(parsed);
  } catch {
    return fail('Could not decrypt vault secret.');
  } finally {
    key.fill(0);
  }
}
