// RESPONSIBILITY: Zero-dependency RFC 6238 / RFC 4226 TOTP helper using Node crypto only (AD-U05-B01).
// FLOW: Identity MFA services -> core-totp.helper.ts -> Node node:crypto

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const DEFAULT_BYTE_LENGTH = 20;
const DEFAULT_STEP_SECONDS = 30;
const DEFAULT_DIGITS = 6;
const DEFAULT_WINDOW = 1;

export type CoreTotpErrorCode =
  | 'TOTP_SECRET_INVALID'
  | 'TOTP_SECRET_LENGTH_INVALID'
  | 'TOTP_URI_LABEL_INVALID'
  | 'TOTP_STEP_INVALID'
  | 'TOTP_DIGITS_INVALID'
  | 'TOTP_TIMESTAMP_INVALID'
  | 'TOTP_WINDOW_INVALID';

export class CoreTotpError extends Error {
  public readonly code: CoreTotpErrorCode;
  constructor(code: CoreTotpErrorCode, message: string = code) {
    super(message);
    this.name = 'CoreTotpError';
    this.code = code;
  }
}

export interface TotpOtpAuthUriInput {
  readonly issuer: string;
  readonly accountName: string;
  readonly secret: string;
  readonly stepSeconds?: number;
  readonly digits?: number;
}

export interface TotpVerifyOptions {
  readonly window?: number;
  readonly timestampMs?: number;
  readonly stepSeconds?: number;
  readonly digits?: number;
}

function encodeBase32(bytes: Uint8Array): string {
  let bits = 0, value = 0, out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 0x1f];
      bits -= 5;
    }
  }
  return bits > 0 ? out + BASE32_ALPHABET[(value << (5 - bits)) & 0x1f] : out;
}

function decodeBase32(secret: string): Buffer {
  const clean = secret.replace(/\s+/g, '').replace(/=+$/, '').toUpperCase();
  if (!clean) throw new CoreTotpError('TOTP_SECRET_INVALID');
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) throw new CoreTotpError('TOTP_SECRET_INVALID');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  if (bytes.length === 0) throw new CoreTotpError('TOTP_SECRET_INVALID');
  return Buffer.from(bytes);
}

/** Generates a CSPRNG base32-encoded secret (RFC 4648, unpadded). */
export function generateTotpSecret(byteLength = DEFAULT_BYTE_LENGTH): string {
  if (!Number.isInteger(byteLength) || byteLength < 10 || byteLength > 64) throw new CoreTotpError('TOTP_SECRET_LENGTH_INVALID');
  return encodeBase32(randomBytes(byteLength));
}

/** Builds a standard otpauth://totp URI for authenticator app enrollment. */
export function buildTotpOtpAuthUri(input: TotpOtpAuthUriInput): string {
  const issuer = input.issuer.trim();
  const accountName = input.accountName.trim();
  const secret = input.secret.replace(/\s+/g, '').replace(/=+$/, '').toUpperCase();
  const period = input.stepSeconds ?? DEFAULT_STEP_SECONDS;
  const digits = input.digits ?? DEFAULT_DIGITS;
  if (!issuer || !accountName) throw new CoreTotpError('TOTP_URI_LABEL_INVALID');
  decodeBase32(secret);
  if (!Number.isInteger(period) || period <= 0) throw new CoreTotpError('TOTP_STEP_INVALID');
  if (!Number.isInteger(digits) || digits < 6 || digits > 8) throw new CoreTotpError('TOTP_DIGITS_INVALID');
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}`;
  const params = new URLSearchParams({ secret, issuer, algorithm: 'SHA1', digits: String(digits), period: String(period) });
  return `otpauth://totp/${label}?${params.toString()}`;
}

/** Computes an RFC 6238 HMAC-SHA1 TOTP code for the given secret and timestamp. */
export function computeTotpCode(
  secret: string,
  timestampMs = Date.now(),
  stepSeconds = DEFAULT_STEP_SECONDS,
  digits = DEFAULT_DIGITS,
): string {
  if (!Number.isFinite(timestampMs) || timestampMs < 0) throw new CoreTotpError('TOTP_TIMESTAMP_INVALID');
  if (!Number.isInteger(stepSeconds) || stepSeconds <= 0) throw new CoreTotpError('TOTP_STEP_INVALID');
  if (!Number.isInteger(digits) || digits < 6 || digits > 8) throw new CoreTotpError('TOTP_DIGITS_INVALID');
  const key = decodeBase32(secret);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(Math.floor(timestampMs / 1000 / stepSeconds)), 0);
  const hmac = createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1]! & 0x0f;
  const binary = ((hmac[offset]! & 0x7f) << 24) | ((hmac[offset + 1]! & 0xff) << 16)
    | ((hmac[offset + 2]! & 0xff) << 8) | (hmac[offset + 3]! & 0xff);
  return String(binary % 10 ** digits).padStart(digits, '0');
}

/** Verifies a TOTP code across [-window, +window] steps using constant-time comparison. */
export function verifyTotpCode(secret: string, code: string, options: TotpVerifyOptions = {}): boolean {
  const window = options.window ?? DEFAULT_WINDOW;
  const timestampMs = options.timestampMs ?? Date.now();
  const stepSeconds = options.stepSeconds ?? DEFAULT_STEP_SECONDS;
  const digits = options.digits ?? DEFAULT_DIGITS;
  if (!Number.isInteger(window) || window < 0 || window > 10) throw new CoreTotpError('TOTP_WINDOW_INVALID');
  const normalizedCode = code.trim();
  if (normalizedCode.length !== digits || !/^\d+$/.test(normalizedCode)) return false;
  const provided = Buffer.from(normalizedCode, 'utf8');
  let matched = false;
  for (let delta = -window; delta <= window; delta += 1) {
    const slotMs = timestampMs + delta * stepSeconds * 1000;
    if (slotMs < 0) continue;
    const expected = Buffer.from(computeTotpCode(secret, slotMs, stepSeconds, digits), 'utf8');
    if (expected.length === provided.length && timingSafeEqual(expected, provided)) matched = true;
  }
  return matched;
}
