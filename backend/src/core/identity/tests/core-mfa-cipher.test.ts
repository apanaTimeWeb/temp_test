// RESPONSIBILITY: Unit and security tests for fail-closed AES-256-GCM MFA secret cipher (AD-U05-B01).

import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { describe, it } from 'node:test';

import {
  MfaCipherError,
  MfaEncryptionKeyError,
  decryptMfaSecret,
  encryptMfaSecret,
  parseMfaEncryptionKey,
} from '@/core/identity/helpers/core-mfa-cipher.helper.js';

const KEY_A_BYTES = randomBytes(32);
const KEY_A_HEX = KEY_A_BYTES.toString('hex');
const KEY_A_BASE64 = KEY_A_BYTES.toString('base64');
const KEY_B_HEX = randomBytes(32).toString('hex');
const SAMPLE_SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';

function flipHexChar(hex: string, index = 0): string {
  const flipped = (Number.parseInt(hex[index]!, 16) ^ 0x0f).toString(16);
  return hex.slice(0, index) + flipped + hex.slice(index + 1);
}

describe('core-mfa-cipher.helper (AES-256-GCM)', () => {
  it('roundtrips secrets with 64-char hex keys and base64 keys (padded & unpadded)', () => {
    const encHex = encryptMfaSecret(SAMPLE_SECRET, KEY_A_HEX);
    assert.match(encHex, /^v1:[0-9a-f]{24}:[0-9a-f]{32}:(?:[0-9a-f]{2})+$/);
    assert.equal(decryptMfaSecret(encHex, KEY_A_HEX), SAMPLE_SECRET);
    assert.equal(decryptMfaSecret(encHex, KEY_A_HEX.toUpperCase()), SAMPLE_SECRET);
    assert.equal(decryptMfaSecret(encHex, `  ${KEY_A_BASE64}  `), SAMPLE_SECRET);
    assert.equal(decryptMfaSecret(encHex, KEY_A_BASE64.replace(/=+$/, '')), SAMPLE_SECRET);

    const encB64 = encryptMfaSecret('सही-secret-✓', KEY_A_BASE64);
    assert.equal(decryptMfaSecret(encB64, KEY_A_HEX), 'सही-secret-✓');
  });

  it('uses process.env.MFA_ENCRYPTION_KEY when rawKey is omitted and does not fall back on explicit empty string', () => {
    const previous = process.env.MFA_ENCRYPTION_KEY;
    try {
      process.env.MFA_ENCRYPTION_KEY = KEY_A_HEX;
      const encrypted = encryptMfaSecret(SAMPLE_SECRET);
      assert.equal(decryptMfaSecret(encrypted), SAMPLE_SECRET);
      assert.throws(
        () => parseMfaEncryptionKey(''),
        (err: unknown) => err instanceof MfaEncryptionKeyError && err.code === 'MFA_ENCRYPTION_KEY_MISSING',
      );
      delete process.env.MFA_ENCRYPTION_KEY;
      assert.throws(
        () => parseMfaEncryptionKey(),
        (err: unknown) => err instanceof MfaEncryptionKeyError && err.code === 'MFA_ENCRYPTION_KEY_MISSING',
      );
    } finally {
      if (previous === undefined) delete process.env.MFA_ENCRYPTION_KEY;
      else process.env.MFA_ENCRYPTION_KEY = previous;
    }
  });

  it('produces a unique random 12-byte IV and ciphertext on every encryption', () => {
    const first = encryptMfaSecret(SAMPLE_SECRET, KEY_A_HEX);
    const second = encryptMfaSecret(SAMPLE_SECRET, KEY_A_HEX);
    assert.notEqual(first, second);
    const [, iv1, , ct1] = first.split(':');
    const [, iv2, , ct2] = second.split(':');
    assert.notEqual(iv1, iv2);
    assert.notEqual(ct1, ct2);
  });

  it('rejects tampered ciphertext, authTag, IV, and wrong decryption keys', () => {
    const encrypted = encryptMfaSecret(SAMPLE_SECRET, KEY_A_HEX);
    const [version, iv, tag, ct] = encrypted.split(':') as [string, string, string, string];

    const badCt = `${version}:${iv}:${tag}:${flipHexChar(ct)}`;
    const badTag = `${version}:${iv}:${flipHexChar(tag)}:${ct}`;
    const badIv = `${version}:${flipHexChar(iv)}:${tag}:${ct}`;

    for (const payload of [badCt, badTag, badIv]) {
      assert.throws(
        () => decryptMfaSecret(payload, KEY_A_HEX),
        (err: unknown) => err instanceof MfaCipherError && err.code === 'MFA_SECRET_DECRYPT_FAILED',
      );
    }
    assert.throws(
      () => decryptMfaSecret(encrypted, KEY_B_HEX),
      (err: unknown) => err instanceof MfaCipherError && err.code === 'MFA_SECRET_DECRYPT_FAILED',
    );
  });

  it('fails closed on missing, whitespace, short, or malformed encryption keys', () => {
    for (const missing of [undefined, '', '   ']) {
      const prev = process.env.MFA_ENCRYPTION_KEY;
      delete process.env.MFA_ENCRYPTION_KEY;
      try {
        assert.throws(
          () => parseMfaEncryptionKey(missing),
          (err: unknown) => err instanceof MfaEncryptionKeyError && err.code === 'MFA_ENCRYPTION_KEY_MISSING',
        );
      } finally {
        if (prev !== undefined) process.env.MFA_ENCRYPTION_KEY = prev;
      }
    }

    const shortHex = randomBytes(16).toString('hex');
    const shortB64 = randomBytes(16).toString('base64');
    const longHex = randomBytes(33).toString('hex');
    const nonCanonicalB64 = `${KEY_A_BASE64.slice(0, 42)}B=`;
    for (const bad of [shortHex, shortB64, longHex, 'not-a-valid-key!!!', nonCanonicalB64]) {
      assert.throws(
        () => parseMfaEncryptionKey(bad),
        (err: unknown) => err instanceof MfaEncryptionKeyError && err.code === 'MFA_ENCRYPTION_KEY_INVALID',
      );
    }
  });

  it('rejects invalid payload formats and empty plaintext', () => {
    assert.throws(
      () => encryptMfaSecret('', KEY_A_HEX),
      (err: unknown) => err instanceof MfaCipherError && err.code === 'MFA_SECRET_PLAINTEXT_INVALID',
    );

    const encrypted = encryptMfaSecret(SAMPLE_SECRET, KEY_A_HEX);
    const [, iv, tag, ct] = encrypted.split(':') as [string, string, string, string];
    const invalidPayloads = [
      '',
      'v1:only:three',
      `v1:${iv}:${tag}:${ct}:extra`,
      `v2:${iv}:${tag}:${ct}`,
      `v1:${iv.slice(0, 22)}:${tag}:${ct}`,
      `v1:${iv}:${tag.slice(0, 30)}:${ct}`,
      `v1:${iv}:${tag}:`,
      `v1:${iv}:${tag}:zz`,
    ];
    for (const payload of invalidPayloads) {
      assert.throws(
        () => decryptMfaSecret(payload, KEY_A_HEX),
        (err: unknown) => err instanceof MfaCipherError && err.code === 'MFA_SECRET_PAYLOAD_INVALID',
      );
    }
  });
});
