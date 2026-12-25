// RESPONSIBILITY: RFC 6238 Appendix B SHA-1 test vectors and security tests for core-totp.helper.ts.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CoreTotpError,
  buildTotpOtpAuthUri,
  computeTotpCode,
  generateTotpSecret,
  verifyTotpCode,
} from '@/core/identity/helpers/core-totp.helper.js';

// RFC 6238 Appendix B ASCII secret "12345678901234567890" encoded in RFC 4648 base32
const RFC6238_SHA1_SECRET_BASE32 = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

const RFC6238_SHA1_VECTORS: ReadonlyArray<{ epochSeconds: number; code8: string }> = [
  { epochSeconds: 59, code8: '94287082' },
  { epochSeconds: 1111111109, code8: '07081804' },
  { epochSeconds: 1111111111, code8: '14050471' },
  { epochSeconds: 1234567890, code8: '89005924' },
  { epochSeconds: 2000000000, code8: '69279037' },
  { epochSeconds: 20000000000, code8: '65353130' },
];

describe('core-totp.helper (RFC 6238 HMAC-SHA1)', () => {
  it('matches all 6 official RFC 6238 Appendix B SHA-1 8-digit test vectors', () => {
    for (const vec of RFC6238_SHA1_VECTORS) {
      const code = computeTotpCode(RFC6238_SHA1_SECRET_BASE32, vec.epochSeconds * 1000, 30, 8);
      assert.equal(code, vec.code8, `Mismatch at epoch ${vec.epochSeconds}`);
    }
  });

  it('produces matching 6-digit truncation and accepts lowercase/whitespace-padded base32 secrets', () => {
    assert.equal(computeTotpCode(RFC6238_SHA1_SECRET_BASE32, 59_000, 30, 6), '287082');
    assert.equal(computeTotpCode('gezd gnbv gy3t qojq gezd gnbv gy3t qojq', 59_000, 30, 6), '287082');
  });

  it('generates unique unpadded RFC 4648 base32 secrets from CSPRNG bytes', () => {
    const first = generateTotpSecret();
    const second = generateTotpSecret();
    assert.equal(first.length, 32); // 20 bytes * 8 / 5 = 32 chars
    assert.match(first, /^[A-Z2-7]+$/);
    assert.match(second, /^[A-Z2-7]+$/);
    assert.notEqual(first, second);
    assert.equal(generateTotpSecret(10).length, 16);
    assert.throws(() => generateTotpSecret(4), /TOTP_SECRET_LENGTH_INVALID/);
    assert.throws(() => generateTotpSecret(100), /TOTP_SECRET_LENGTH_INVALID/);
  });

  it('builds standards-compliant otpauth://totp URIs with encoded labels and query params', () => {
    const uri = buildTotpOtpAuthUri({
      issuer: 'Smart Library 360',
      accountName: 'admin@example.com',
      secret: RFC6238_SHA1_SECRET_BASE32,
    });
    assert.ok(uri.startsWith('otpauth://totp/Smart%20Library%20360:admin%40example.com?'));
    const parsed = new URL(uri);
    assert.equal(parsed.protocol, 'otpauth:');
    assert.equal(parsed.searchParams.get('secret'), RFC6238_SHA1_SECRET_BASE32);
    assert.equal(parsed.searchParams.get('issuer'), 'Smart Library 360');
    assert.equal(parsed.searchParams.get('algorithm'), 'SHA1');
    assert.equal(parsed.searchParams.get('digits'), '6');
    assert.equal(parsed.searchParams.get('period'), '30');
    assert.throws(() => buildTotpOtpAuthUri({ issuer: '', accountName: 'a@b.c', secret: RFC6238_SHA1_SECRET_BASE32 }), /TOTP_URI_LABEL_INVALID/);
    assert.throws(() => buildTotpOtpAuthUri({ issuer: 'App', accountName: 'a@b.c', secret: 'INVALID!1' }), /TOTP_SECRET_INVALID/);
  });

  it('verifies codes inside [-window, +window] and rejects stale/future/malformed codes', () => {
    const now = 1_234_567_890_000;
    const prevCode = computeTotpCode(RFC6238_SHA1_SECRET_BASE32, now - 30_000, 30, 6);
    const currCode = computeTotpCode(RFC6238_SHA1_SECRET_BASE32, now, 30, 6);
    const nextCode = computeTotpCode(RFC6238_SHA1_SECRET_BASE32, now + 30_000, 30, 6);
    const tooOldCode = computeTotpCode(RFC6238_SHA1_SECRET_BASE32, now - 60_000, 30, 6);
    const tooNewCode = computeTotpCode(RFC6238_SHA1_SECRET_BASE32, now + 60_000, 30, 6);

    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, currCode, { timestampMs: now }), true);
    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, prevCode, { window: 1, timestampMs: now }), true);
    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, nextCode, { window: 1, timestampMs: now }), true);
    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, prevCode, { window: 0, timestampMs: now }), false);
    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, tooOldCode, { window: 1, timestampMs: now }), false);
    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, tooNewCode, { window: 1, timestampMs: now }), false);
    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, '12345', { timestampMs: now }), false);
    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, '12345a', { timestampMs: now }), false);
    assert.equal(verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, '000000', { timestampMs: 1_234_567_890_000 }), false);
    assert.throws(
      () => verifyTotpCode(RFC6238_SHA1_SECRET_BASE32, currCode, { window: 11, timestampMs: now }),
      (err: unknown) => err instanceof CoreTotpError && err.code === 'TOTP_WINDOW_INVALID' && err.message === 'TOTP_WINDOW_INVALID',
    );
    assert.throws(
      () => verifyTotpCode('bad!secret', currCode, { timestampMs: now }),
      (err: unknown) => err instanceof CoreTotpError && err.code === 'TOTP_SECRET_INVALID' && err.message === 'TOTP_SECRET_INVALID',
    );
  });
});
