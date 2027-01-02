// RESPONSIBILITY: Pure Node crypto RFC 6238 TOTP (HMAC-SHA1, Base32) and recovery-code verification helpers (zero external deps).
// FLOW: PublicAuthSignInService -> verifyTotpCode / verifyAndConsumeRecoveryCode

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

/**
 * Encodes raw bytes into RFC 4648 Base32 without padding.
 */
export function encodeBase32(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

/**
 * Decodes an RFC 4648 Base32 string (ignoring spaces, hyphens, and padding).
 */
export function decodeBase32(input: string): Buffer {
  const cleaned = input.toUpperCase().replace(/[\s=-]+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error('MFA.TOTP_SECRET_INVALID');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/**
 * Generates a fresh 20-byte random Base32 TOTP secret.
 */
export function generateTotpSecret(): string {
  return encodeBase32(randomBytes(20));
}

/**
 * Computes a 6-digit RFC 6238 TOTP code for the given counter step.
 */
export function computeTotpAtCounter(secretBase32: string, counter: number): string {
  const key = decodeBase32(secretBase32);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, '0');
}

/**
 * Verifies a 6-digit TOTP code allowing ±windowSteps clock skew (default ±1 = ±30s).
 */
export function verifyTotpCode(
  secretBase32: string,
  submittedCode: string,
  options?: { readonly nowMs?: number; readonly windowSteps?: number },
): boolean {
  const normalized = submittedCode.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalized)) return false;
  const nowMs = options?.nowMs ?? Date.now();
  const windowSteps = options?.windowSteps ?? 1;
  const currentCounter = Math.floor(nowMs / 1000 / TOTP_STEP_SECONDS);
  const submittedBuf = Buffer.from(normalized, 'utf8');
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    const candidate = computeTotpAtCounter(secretBase32, currentCounter + delta);
    const candidateBuf = Buffer.from(candidate, 'utf8');
    if (submittedBuf.length === candidateBuf.length && timingSafeEqual(submittedBuf, candidateBuf)) {
      return true;
    }
  }
  return false;
}

/** Hashes a recovery code (normalized uppercase, hyphens stripped) with SHA-256. */
export function hashMfaRecoveryCode(rawCode: string): string {
  const normalized = rawCode.trim().toUpperCase().replace(/[\s-]+/g, '');
  return createHash('sha256').update(normalized).digest('hex');
}

function hashLegacyHyphenatedRecoveryCode(rawCode: string): string | null {
  const upper = rawCode.trim().toUpperCase();
  if (!upper.includes('-')) return null;
  return createHash('sha256').update(upper).digest('hex');
}

/**
 * Checks a submitted recovery code against stored SHA-256 digests and returns remaining digests if matched.
 * Accepts both canonical hyphen-stripped digests and legacy hyphenated digests.
 */
export function consumeMfaRecoveryCode(
  rawCode: string,
  storedHashes: readonly string[],
): { readonly matched: boolean; readonly remainingHashes: readonly string[]; readonly matchedHash?: string } {
  const candidateDigests = [hashMfaRecoveryCode(rawCode)];
  const legacyDigest = hashLegacyHyphenatedRecoveryCode(rawCode);
  if (legacyDigest && legacyDigest !== candidateDigests[0]) candidateDigests.push(legacyDigest);
  let matchedIndex = -1;
  let matchedHash: string | undefined;
  for (let i = 0; i < storedHashes.length; i += 1) {
    const storedLower = String(storedHashes[i] ?? '').toLowerCase();
    const candidateBuf = Buffer.from(storedLower, 'utf8');
    for (const digest of candidateDigests) {
      const digestBuf = Buffer.from(digest, 'utf8');
      if (candidateBuf.length === digestBuf.length && timingSafeEqual(candidateBuf, digestBuf)) {
        matchedIndex = i;
        matchedHash = storedLower;
        break;
      }
    }
    if (matchedIndex !== -1) break;
  }
  if (matchedIndex === -1) return { matched: false, remainingHashes: storedHashes };
  return {
    matched: true,
    remainingHashes: storedHashes.filter((_, idx) => idx !== matchedIndex),
    matchedHash,
  };
}
