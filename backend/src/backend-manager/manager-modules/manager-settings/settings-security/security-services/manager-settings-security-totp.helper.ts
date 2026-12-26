// RESPONSIBILITY: Pure RFC 6238 HMAC-SHA1 TOTP verification helper using node:crypto (zero external dependencies).
// FLOW: manager-settings-security-mfa.helper.ts -> verifyTotpCode

import { createHmac, timingSafeEqual } from 'node:crypto';

import { ManagerSettingsSecurityValidationException } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-exceptions/manager-settings-security.exceptions.js';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function decodeBase32(input: string): Buffer {
  const clean = input.replace(/=+$/g, '').replace(/\s+/g, '').toUpperCase();
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new ManagerSettingsSecurityValidationException('Invalid Base32 character');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** Computes a 6-digit RFC 6238 TOTP code for a given Base32 secret and Unix time step. */
export function computeTotpCode(secretBase32: string, stepCounter: number): string {
  const key = decodeBase32(secretBase32);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(stepCounter));
  const digest = createHmac('sha1', key).update(counter).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

/** Constant-time verification allowing +/- window 30s steps for clock drift. */
export function verifyTotpCode(
  secretBase32: string,
  candidateCode: string,
  nowMs: number = Date.now(),
  windowSteps = 1,
): boolean {
  const clean = String(candidateCode ?? '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean) || !secretBase32.trim()) return false;
  const currentStep = Math.floor(nowMs / 30_000);
  const candidateBuf = Buffer.from(clean, 'utf8');
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    try {
      const expected = computeTotpCode(secretBase32, currentStep + delta);
      const expectedBuf = Buffer.from(expected, 'utf8');
      if (expectedBuf.length === candidateBuf.length && timingSafeEqual(expectedBuf, candidateBuf)) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}
