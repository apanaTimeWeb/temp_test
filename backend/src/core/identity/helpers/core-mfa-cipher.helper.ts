// RESPONSIBILITY: Fail-closed AES-256-GCM cipher helper for MFA secrets using Node crypto only (AD-U05-B01).
// FLOW: Identity MFA services -> core-mfa-cipher.helper.ts -> Node node:crypto

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const CIPHER_VERSION = 'v1';
const KEY_BYTE_LENGTH = 32;
const IV_BYTE_LENGTH = 12;
const AUTH_TAG_BYTE_LENGTH = 16;
const HEX_KEY_PATTERN = /^[0-9a-fA-F]{64}$/;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const HEX_IV_PATTERN = /^[0-9a-fA-F]{24}$/;
const HEX_TAG_PATTERN = /^[0-9a-fA-F]{32}$/;
const HEX_BYTES_PATTERN = /^(?:[0-9a-fA-F]{2})+$/;

export type MfaEncryptionKeyErrorCode = 'MFA_ENCRYPTION_KEY_MISSING' | 'MFA_ENCRYPTION_KEY_INVALID';
export type MfaCipherErrorCode =
  | 'MFA_SECRET_PLAINTEXT_INVALID'
  | 'MFA_SECRET_PAYLOAD_INVALID'
  | 'MFA_SECRET_DECRYPT_FAILED';

export class MfaEncryptionKeyError extends Error {
  public readonly code: MfaEncryptionKeyErrorCode;
  constructor(code: MfaEncryptionKeyErrorCode, message: string) {
    super(message);
    this.name = 'MfaEncryptionKeyError';
    this.code = code;
  }
}

export class MfaCipherError extends Error {
  public readonly code: MfaCipherErrorCode;
  constructor(code: MfaCipherErrorCode, message: string) {
    super(message);
    this.name = 'MfaCipherError';
    this.code = code;
  }
}

/** Parses a 32-byte MFA encryption key from 64-char hex or base64; fails closed if missing or invalid. */
export function parseMfaEncryptionKey(rawKey?: string): Buffer {
  const source = rawKey ?? process.env.MFA_ENCRYPTION_KEY;
  const candidate = typeof source === 'string' ? source.trim() : '';
  if (!candidate) {
    throw new MfaEncryptionKeyError('MFA_ENCRYPTION_KEY_MISSING', 'MFA_ENCRYPTION_KEY is required (32-byte hex or base64).');
  }
  if (HEX_KEY_PATTERN.test(candidate)) return Buffer.from(candidate, 'hex');
  if (BASE64_PATTERN.test(candidate)) {
    const decoded = Buffer.from(candidate, 'base64');
    if (decoded.length === KEY_BYTE_LENGTH && decoded.toString('base64').replace(/=+$/, '') === candidate.replace(/=+$/, '')) {
      return decoded;
    }
  }
  throw new MfaEncryptionKeyError('MFA_ENCRYPTION_KEY_INVALID', 'MFA_ENCRYPTION_KEY must decode to exactly 32 bytes (hex or base64).');
}

/** Encrypts an MFA secret with AES-256-GCM and a fresh 12-byte IV, returning v1:<ivHex>:<authTagHex>:<ciphertextHex>. */
export function encryptMfaSecret(plaintext: string, rawKey?: string): string {
  const key = parseMfaEncryptionKey(rawKey);
  try {
    if (typeof plaintext !== 'string' || plaintext.length === 0) {
      throw new MfaCipherError('MFA_SECRET_PLAINTEXT_INVALID', 'MFA secret plaintext must be a non-empty string.');
    }
    const iv = randomBytes(IV_BYTE_LENGTH);
    const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_BYTE_LENGTH });
    const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${CIPHER_VERSION}:${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertext.toString('hex')}`;
  } finally {
    key.fill(0);
  }
}

/** Decrypts a versioned AES-256-GCM MFA secret payload; fails closed on invalid format, tampering, or wrong key. */
export function decryptMfaSecret(payload: string, rawKey?: string): string {
  const key = parseMfaEncryptionKey(rawKey);
  try {
    if (typeof payload !== 'string') {
      throw new MfaCipherError('MFA_SECRET_PAYLOAD_INVALID', 'Encrypted MFA payload must be a string.');
    }
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== CIPHER_VERSION
      || !HEX_IV_PATTERN.test(parts[1]!) || !HEX_TAG_PATTERN.test(parts[2]!) || !HEX_BYTES_PATTERN.test(parts[3]!)) {
      throw new MfaCipherError('MFA_SECRET_PAYLOAD_INVALID', 'Encrypted MFA payload format is invalid.');
    }
    const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(parts[1]!, 'hex'), { authTagLength: AUTH_TAG_BYTE_LENGTH });
    decipher.setAuthTag(Buffer.from(parts[2]!, 'hex'));
    try {
      return Buffer.concat([decipher.update(Buffer.from(parts[3]!, 'hex')), decipher.final()]).toString('utf8');
    } catch {
      throw new MfaCipherError('MFA_SECRET_DECRYPT_FAILED', 'Unable to decrypt MFA secret with provided key.');
    }
  } finally {
    key.fill(0);
  }
}
