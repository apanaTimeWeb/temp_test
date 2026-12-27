// RESPONSIBILITY: Shared HMAC-SHA256 signer & timing-safe verifier for compact `idc1.<payload>.<sig>` ID card QR tokens (U12/U26).
// FLOW: members-id-card-generator (sign) & attendance-qr-scanner (verify) -> core/utils/qr-id-token.utils.ts

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';

let ephemeralSecret: string | null = null;

export interface VerifiedIdCardQrPayload {
  readonly cardId?: string;
  readonly cardNumber?: string;
  readonly smartId?: string;
  readonly issuedDate?: string;
}

export function resolveQrSigningSecret(): string {
  const envSecret = process.env.ID_CARD_QR_SECRET?.trim() || process.env.JWT_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (process.env.NODE_ENV === 'production') {
    throw new ServiceUnavailableException('ID_CARD_QR_SECRET_MISSING: Configure ID_CARD_QR_SECRET or JWT_SECRET (>=16 chars) in production.');
  }
  if (!ephemeralSecret) {
    ephemeralSecret = randomBytes(32).toString('hex');
  }
  return ephemeralSecret;
}

function computeSignature(payload: string): string {
  return createHmac('sha256', resolveQrSigningSecret())
    .update(`idc1.${payload}`)
    .digest('base64url')
    .slice(0, 22);
}

/**
 * Verifies an `idc1.<payload>.<sig>` token using constant-time comparison.
 * Returns decoded payload when authentic, or `null` when malformed/tampered.
 */
export function verifySignedIdCardQrPayload(rawToken: string): VerifiedIdCardQrPayload | null {
  const token = rawToken.trim();
  if (!token.startsWith('idc1.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, payload, providedSig] = parts;
  if (!payload || !providedSig) return null;

  const expectedSig = computeSignature(payload);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const decoded = Buffer.from(payload, 'base64url').toString('utf8');
    if (decoded.startsWith('{')) {
      const parsed = JSON.parse(decoded) as { c?: unknown; n?: unknown; s?: unknown; d?: unknown };
      return {
        ...(typeof parsed.c === 'string' && parsed.c ? { cardId: parsed.c } : {}),
        ...(typeof parsed.n === 'string' && parsed.n ? { cardNumber: parsed.n } : {}),
        ...(typeof parsed.s === 'string' && parsed.s ? { smartId: parsed.s } : {}),
        ...(typeof parsed.d === 'string' && parsed.d ? { issuedDate: parsed.d } : {}),
      };
    }
    const [cardId, issuedDate] = decoded.split('|');
    if (!cardId) return null;
    return {
      cardId,
      ...(issuedDate ? { issuedDate } : {}),
    };
  } catch {
    return null;
  }
}

/**
 * Signs an `idc1.<payload>.<sig>` token (used by tests & shared ID card generation).
 */
export function signIdCardQrPayload(input: {
  readonly cardId: string;
  readonly cardNumber: string;
  readonly smartId: string;
  readonly issuedDate: string;
  readonly maxLength?: number;
}): string {
  const maxLen = input.maxLength ?? 255;
  const payload = Buffer.from(
    JSON.stringify({
      c: input.cardId.slice(0, 36),
      n: input.cardNumber.slice(0, 40),
      s: input.smartId.slice(0, 32),
      d: input.issuedDate.slice(0, 10),
    }),
    'utf8',
  ).toString('base64url');
  const token = `idc1.${payload}.${computeSignature(payload)}`;
  if (token.length <= maxLen) return token;
  const compactPayload = Buffer.from(`${input.cardId}|${input.issuedDate}`, 'utf8').toString('base64url');
  return `idc1.${compactPayload}.${computeSignature(compactPayload)}`;
}
