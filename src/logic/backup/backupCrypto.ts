import { gcm } from '@noble/ciphers/aes.js';
import { bytesToUtf8 } from '@noble/ciphers/utils.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import * as Crypto from 'expo-crypto';

import { KDF_ALGORITHM } from '../crypto/keyDerivation';
import { fail, ok, type ActionResult } from '../utils/result';
import {
  BACKUP_FORMAT_VERSION,
  isBackupArchiveV1,
  MIN_BACKUP_PASSPHRASE_LENGTH,
  type BackupArchiveHeader,
  type BackupArchiveV1,
  type BackupPayload,
} from './backupFormat';

export const BACKUP_PBKDF2_ITERATIONS = 100_000;
const KEY_BYTES = 32;
const SALT_BYTES = 16;
const NONCE_BYTES = 12;

function encodeHeaderAad(header: BackupArchiveHeader): Uint8Array {
  return utf8ToBytes(
    JSON.stringify([
      header.formatVersion,
      header.schemaVersion,
      header.createdAt,
      header.kdf,
      header.iterations,
    ])
  );
}

export async function createEncryptedBackup(
  payload: BackupPayload,
  passphrase: string
): Promise<ActionResult<BackupArchiveV1>> {
  if (passphrase.length < MIN_BACKUP_PASSPHRASE_LENGTH) {
    return fail(
      `Backup passphrase must be at least ${MIN_BACKUP_PASSPHRASE_LENGTH} characters.`
    );
  }

  let key: Uint8Array | null = null;

  try {
    const salt = await Crypto.getRandomBytesAsync(SALT_BYTES);
    const nonce = await Crypto.getRandomBytesAsync(NONCE_BYTES);

    await new Promise((resolve) => setTimeout(resolve, 0));
    key = pbkdf2(sha256, passphrase, salt, {
      c: BACKUP_PBKDF2_ITERATIONS,
      dkLen: KEY_BYTES,
    });

    const header: BackupArchiveHeader = {
      formatVersion: BACKUP_FORMAT_VERSION,
      schemaVersion: payload.schemaVersion,
      createdAt: payload.exportedAt,
      kdf: KDF_ALGORITHM,
      iterations: BACKUP_PBKDF2_ITERATIONS,
    };

    const plaintext = utf8ToBytes(JSON.stringify(payload));
    const payloadSha256 = bytesToHex(sha256(plaintext));
    const aad = encodeHeaderAad(header);
    const ciphertext = gcm(key, nonce, aad).encrypt(plaintext);
    plaintext.fill(0);

    return ok({
      ...header,
      saltHex: bytesToHex(salt),
      nonceHex: bytesToHex(nonce),
      ciphertextHex: bytesToHex(ciphertext),
      payloadSha256,
    });
  } catch {
    return fail('Failed to encrypt backup archive.');
  } finally {
    key?.fill(0);
  }
}

export async function decryptAndValidateBackup(
  rawArchive: unknown,
  passphrase: string,
  maxSupportedSchemaVersion: number
): Promise<ActionResult<BackupPayload>> {
  if (!isBackupArchiveV1(rawArchive)) {
    return fail('Unsupported or malformed backup file.');
  }

  if (rawArchive.schemaVersion > maxSupportedSchemaVersion) {
    return fail('Backup was created by a newer version of OwnOS.');
  }

  let key: Uint8Array | null = null;

  try {
    const salt = hexToBytes(rawArchive.saltHex);
    const nonce = hexToBytes(rawArchive.nonceHex);
    const ciphertext = hexToBytes(rawArchive.ciphertextHex);

    await new Promise((resolve) => setTimeout(resolve, 0));
    key = pbkdf2(sha256, passphrase, salt, {
      c: rawArchive.iterations,
      dkLen: KEY_BYTES,
    });

    const aad = encodeHeaderAad({
      formatVersion: rawArchive.formatVersion,
      schemaVersion: rawArchive.schemaVersion,
      createdAt: rawArchive.createdAt,
      kdf: rawArchive.kdf,
      iterations: rawArchive.iterations,
    });

    const plaintext = gcm(key, nonce, aad).decrypt(ciphertext);
    const actualHash = bytesToHex(sha256(plaintext));

    if (actualHash !== rawArchive.payloadSha256) {
      plaintext.fill(0);
      return fail('Backup integrity hash mismatch.');
    }

    const parsed = JSON.parse(bytesToUtf8(plaintext)) as BackupPayload;
    plaintext.fill(0);

    if (
      parsed.schemaVersion !== rawArchive.schemaVersion ||
      typeof parsed.tables !== 'object' ||
      parsed.tables === null
    ) {
      return fail('Backup payload structure is invalid.');
    }

    return ok(parsed);
  } catch {
    return fail('Wrong backup passphrase or tampered backup file.');
  } finally {
    key?.fill(0);
  }
}
