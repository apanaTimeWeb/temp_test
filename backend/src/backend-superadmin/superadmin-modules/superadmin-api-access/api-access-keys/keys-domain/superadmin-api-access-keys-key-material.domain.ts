// RESPONSIBILITY: Framework-free domain rules/models for api-access-keys (key material).
// FLOW: services/repositories -> superadmin-api-access-keys-key-material.domain.ts

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

// API-key-specific candidate format; not a host authentication or issuance contract.
const secretPattern = /^pk_v1_[A-Za-z0-9_-]{43}$/;
const hashPattern = /^[0-9a-f]{64}$/;
export interface CandidateKeyMaterial {
  readonly keyPrefix: string;
  readonly keyHash: string;
  /** Ephemeral only: never persist, log, cache or include in general metadata. */
  readonly plainTextSecret: string;
}
function digest(secret: string): Buffer { return createHash('sha256').update(secret,'utf8').digest(); }
/** Generate 256-bit random material; no persistence, activation or response handling. */
export function createCandidateKeyMaterial(): CandidateKeyMaterial {
  const plainTextSecret = 'pk_v1_' + randomBytes(32).toString('base64url');
  return Object.freeze({keyPrefix:plainTextSecret.slice(0,12),keyHash:digest(plainTextSecret).toString('hex'),plainTextSecret});
}
/** Constant-time digest comparison only. A match does not authorize access. */
export function matchesCandidateKeyDigest(secret: unknown, hash: unknown): boolean {
  if (typeof secret !== 'string' || !secretPattern.test(secret) || typeof hash !== 'string' || !hashPattern.test(hash)) return false;
  return timingSafeEqual(digest(secret),Buffer.from(hash,'hex'));
}
/** Local conservative eligibility guard, not an RBAC or IP/rate-limit decision. */
export function isCandidateKeyTimeEligible(status: unknown, revokedAt: unknown, expiresAt: unknown, nowMs: unknown): boolean {
  if ((status !== 'active' && status !== 'expiring_soon') || revokedAt !== null || typeof nowMs !== 'number' || !Number.isSafeInteger(nowMs) || nowMs < 0) return false;
  if (expiresAt === null) return status === 'active';
  return typeof expiresAt === 'number' && Number.isSafeInteger(expiresAt) && expiresAt > nowMs;
}
