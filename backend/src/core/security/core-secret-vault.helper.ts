// RESPONSIBILITY: Pure Node crypto AES-256-GCM secret vault helper for encrypting provider credentials, webhook signing secrets, and backups.
// FLOW: Services/Repositories -> encryptSecretValue / decryptSecretValue -> encrypted envelope string (v1:iv:tag:ciphertext)

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const ENVELOPE_PREFIX = 'v1';
const IV_BYTES = 12;
const TAG_BYTES = 16;

function parseKeyMaterial(rawKey: string | undefined): Buffer | null {
  const trimmed = rawKey?.trim();
  if (!trimmed) return null;
  if (/^[0-9a-f]{64}$/i.test(trimmed)) return Buffer.from(trimmed, 'hex');
  try {
    const b64 = Buffer.from(trimmed, 'base64');
    if (b64.length === 32) return b64;
  } catch {
    // Fall through to SHA-256 derivation only for non-empty high-entropy passphrases.
  }
  if (trimmed.length >= 16) return createHash('sha256').update(trimmed).digest();
  return null;
}

/**
 * Resolves a 32-byte AES-256-GCM key from the preferred env var name with explicit fallback chain.
 */
export function resolveVaultKey(
  env: Readonly<Record<string, string | undefined>>,
  envNames: readonly string[],
): Buffer | null {
  for (const name of envNames) {
    const key = parseKeyMaterial(env[name]);
    if (key) return key;
  }
  return null;
}

/**
 * Encrypts a UTF-8 plaintext string using AES-256-GCM into a versioned `v1:<ivB64>:<tagB64>:<ctB64>` envelope.
 */
export function encryptSecretEnvelope(plaintext: string, key: Buffer): string {
  if (key.length !== 32) throw new Error('VAULT.KEY_LENGTH_INVALID');
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENVELOPE_PREFIX}:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypts a `v1:<ivB64>:<tagB64>:<ctB64>` AES-256-GCM envelope. Throws if tampered or wrong key.
 */
export function decryptSecretEnvelope(envelope: string, key: Buffer): string {
  if (key.length !== 32) throw new Error('VAULT.KEY_LENGTH_INVALID');
  const parts = envelope.split(':');
  if (parts.length !== 4 || parts[0] !== ENVELOPE_PREFIX) {
    throw new Error('VAULT.ENVELOPE_INVALID');
  }
  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const ct = Buffer.from(parts[3], 'base64');
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new Error('VAULT.ENVELOPE_INVALID');
  }
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
}

/**
 * Encrypts binary bytes using AES-256-GCM with format `[4B magic "LOS1"][12B iv][16B tag][ciphertext]`.
 */
export function encryptBinaryPayload(data: Buffer, key: Buffer): Buffer {
  if (key.length !== 32) throw new Error('VAULT.KEY_LENGTH_INVALID');
  const magic = Buffer.from('LOS1', 'ascii');
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(data), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([magic, iv, tag, ct]);
}

/**
 * Decrypts a binary buffer previously produced by `encryptBinaryPayload`.
 */
export function decryptBinaryPayload(payload: Buffer, key: Buffer): Buffer {
  if (key.length !== 32) throw new Error('VAULT.KEY_LENGTH_INVALID');
  const headerLen = 4 + IV_BYTES + TAG_BYTES;
  if (payload.length < headerLen || payload.subarray(0, 4).toString('ascii') !== 'LOS1') {
    throw new Error('VAULT.BINARY_ENVELOPE_INVALID');
  }
  const iv = payload.subarray(4, 4 + IV_BYTES);
  const tag = payload.subarray(4 + IV_BYTES, headerLen);
  const ct = payload.subarray(headerLen);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]);
}
