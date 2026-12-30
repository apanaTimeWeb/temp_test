// RESPONSIBILITY: Pure HS256 JWT signing/verification and SHA-256 session secret helpers for auth-sign-in.
// FLOW: PublicAuthSignInService -> public-auth-sign-in-token.helper.ts

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export interface SignedAccessTokenInput {
  readonly sub: string;
  readonly sid: string;
  readonly email: string;
  readonly role: string;
  readonly ttlMinutes: number;
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly mustChangePassword?: boolean;
  readonly mfaEnrollmentRequired?: boolean;
}

export interface SignedRefreshTokenInput {
  readonly sub: string;
  readonly sid: string;
  readonly jti: string;
  readonly role: string;
  readonly ttlDays: number;
  readonly libraryId?: string;
  readonly branchId?: string;
}

export type VerifiedRefreshClaims =
  | { readonly valid: true; readonly sub: string; readonly sid: string; readonly jti: string; readonly role: string }
  | { readonly valid: false; readonly reason: 'EXPIRED' | 'INVALID' };

/** Computes SHA-256 hex digest of a session secret or request payload. */
export function hashSessionSecret(rawSecret: string): string {
  return createHash('sha256').update(rawSecret).digest('hex');
}

/** Timing-safe equality check for fixed-length SHA-256 hex digests. */
export function timingSafeEqualHex(actualHex: string, expectedHex: string): boolean {
  const a = Buffer.from(actualHex, 'utf8');
  const b = Buffer.from(expectedHex, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function signHs256Jwt(claims: Record<string, unknown>, secret: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const signature = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

/** Signs a compact short-lived access token bound to session and role/tenant claims (Rule 52). */
export function signAccessJwt(input: SignedAccessTokenInput, secret: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + input.ttlMinutes * 60;
  const roleUpper = input.role.toUpperCase();
  const claims: Record<string, unknown> = {
    tokenType: 'access', sub: input.sub, actorId: input.sub, userId: input.sub,
    sid: input.sid, sessionId: input.sid, email: input.email, role: roleUpper,
    roles: [roleUpper], iat: nowSec, exp: expSec, expiresAtMs: expSec * 1000,
  };
  if (input.libraryId) claims.libraryId = input.libraryId;
  if (input.branchId) claims.branchId = input.branchId;
  if (input.mustChangePassword) claims.mustChangePassword = true;
  if (input.mfaEnrollmentRequired) claims.mfaEnrollmentRequired = true;
  return signHs256Jwt(claims, secret);
}

/** Signs a rotation-tracked refresh token bound to `user_sessions.session_token_hash = sha256(jti)`. */
export function signRefreshJwt(input: SignedRefreshTokenInput, secret: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + input.ttlDays * 86400;
  const claims: Record<string, unknown> = {
    tokenType: 'refresh', sub: input.sub, sid: input.sid, jti: input.jti,
    role: input.role.toLowerCase(), iat: nowSec, exp: expSec,
  };
  if (input.libraryId) claims.libraryId = input.libraryId;
  if (input.branchId) claims.branchId = input.branchId;
  return signHs256Jwt(claims, secret);
}

/** Verifies HS256 signature, algorithm, `tokenType === 'refresh'`, and expiry of a refresh JWT. */
export function verifyRefreshJwt(token: string, secret: string): VerifiedRefreshClaims {
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, reason: 'INVALID' };
  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: unknown };
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as { alg?: unknown };
  } catch {
    return { valid: false, reason: 'INVALID' };
  }
  if (!header || header.alg !== 'HS256') return { valid: false, reason: 'INVALID' };
  const expectedSig = createHmac('sha256', secret).update(`${headerB64}.${payloadB64}`).digest('base64url');
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { valid: false, reason: 'INVALID' };
  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return { valid: false, reason: 'INVALID' };
  }
  if (claims.tokenType !== 'refresh' || typeof claims.exp !== 'number' || !Number.isFinite(claims.exp)) {
    return { valid: false, reason: 'INVALID' };
  }
  if (claims.exp * 1000 <= Date.now()) return { valid: false, reason: 'EXPIRED' };
  const sub = typeof claims.sub === 'string' ? claims.sub : '';
  const sid = typeof claims.sid === 'string' ? claims.sid : '';
  const jti = typeof claims.jti === 'string' ? claims.jti : '';
  const role = typeof claims.role === 'string' ? claims.role.toLowerCase() : '';
  if (!sub || !sid || !jti || !role) return { valid: false, reason: 'INVALID' };
  return { valid: true, sub, sid, jti, role };
}

export interface SignedMfaChallengeInput {
  readonly sub: string;
  readonly email: string;
  readonly role: string;
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly ttlMinutes?: number;
}

export type VerifiedMfaChallengeClaims =
  | { readonly valid: true; readonly sub: string; readonly email: string; readonly role: string; readonly libraryId?: string; readonly branchId?: string }
  | { readonly valid: false; readonly reason: 'EXPIRED' | 'INVALID' };

/** Signs a short-lived MFA challenge JWT bound to a single user + role context (no session issued yet). */
export function signMfaChallengeJwt(input: SignedMfaChallengeInput, secret: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const ttlMin = Math.max(1, Math.min(10, input.ttlMinutes ?? 5));
  const expSec = nowSec + ttlMin * 60;
  const claims: Record<string, unknown> = {
    tokenType: 'mfa_challenge',
    sub: input.sub,
    email: input.email,
    role: input.role.toLowerCase(),
    iat: nowSec,
    exp: expSec,
  };
  if (input.libraryId) claims.libraryId = input.libraryId;
  if (input.branchId) claims.branchId = input.branchId;
  return signHs256Jwt(claims, secret);
}

/** Verifies HS256 signature, `tokenType === 'mfa_challenge'`, and expiry of an MFA challenge JWT. */
export function verifyMfaChallengeJwt(token: string, secret: string): VerifiedMfaChallengeClaims {
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, reason: 'INVALID' };
  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: unknown };
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as { alg?: unknown };
  } catch {
    return { valid: false, reason: 'INVALID' };
  }
  if (!header || header.alg !== 'HS256') return { valid: false, reason: 'INVALID' };
  const expectedSig = createHmac('sha256', secret).update(`${headerB64}.${payloadB64}`).digest('base64url');
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { valid: false, reason: 'INVALID' };
  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return { valid: false, reason: 'INVALID' };
  }
  if (claims.tokenType !== 'mfa_challenge' || typeof claims.exp !== 'number' || !Number.isFinite(claims.exp)) {
    return { valid: false, reason: 'INVALID' };
  }
  if (claims.exp * 1000 <= Date.now()) return { valid: false, reason: 'EXPIRED' };
  const sub = typeof claims.sub === 'string' ? claims.sub : '';
  const email = typeof claims.email === 'string' ? claims.email : '';
  const role = typeof claims.role === 'string' ? claims.role.toLowerCase() : '';
  if (!sub || !email || !role) return { valid: false, reason: 'INVALID' };
  return {
    valid: true,
    sub,
    email,
    role,
    ...(typeof claims.libraryId === 'string' ? { libraryId: claims.libraryId } : {}),
    ...(typeof claims.branchId === 'string' ? { branchId: claims.branchId } : {}),
  };
}
