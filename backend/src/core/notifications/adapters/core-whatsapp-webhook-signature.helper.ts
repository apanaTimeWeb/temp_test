// RESPONSIBILITY: Constant-time HMAC-SHA256 verifier for Meta WhatsApp webhook X-Hub-Signature-256 headers.
// FLOW: Webhook ingress controller -> verifyWhatsappWebhookSignature -> fail-closed boolean

import { createHmac, timingSafeEqual } from 'node:crypto';

const SIGNATURE_PREFIX = 'sha256=';
const HEX_64_REGEX = /^[0-9a-f]{64}$/i;
const SHA256_BYTE_LENGTH = 32;

export interface VerifyWhatsappWebhookSignatureParams {
  readonly rawBody: string | Buffer | null | undefined;
  readonly signatureHeader: string | null | undefined;
  readonly appSecret: string | null | undefined;
}

/** Verifies X-Hub-Signature-256 against the raw payload using HMAC-SHA256 and timingSafeEqual. */
export function verifyWhatsappWebhookSignature(
  params: VerifyWhatsappWebhookSignatureParams,
): boolean {
  const { rawBody, signatureHeader, appSecret } = params;

  if (typeof appSecret !== 'string' || appSecret.trim().length === 0) {
    return false;
  }
  if (typeof rawBody !== 'string' && !Buffer.isBuffer(rawBody)) {
    return false;
  }
  if (typeof signatureHeader !== 'string' || !signatureHeader.startsWith(SIGNATURE_PREFIX)) {
    return false;
  }

  const providedHex = signatureHeader.slice(SIGNATURE_PREFIX.length);
  if (!HEX_64_REGEX.test(providedHex)) {
    return false;
  }

  const providedDigest = Buffer.from(providedHex, 'hex');
  const expectedDigest = createHmac('sha256', appSecret).update(rawBody).digest();
  if (
    providedDigest.length !== SHA256_BYTE_LENGTH ||
    expectedDigest.length !== SHA256_BYTE_LENGTH
  ) {
    return false;
  }

  return timingSafeEqual(expectedDigest, providedDigest);
}
