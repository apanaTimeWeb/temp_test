// RESPONSIBILITY: Pure HS256 JWT signing/verification and SHA-256 session secret helpers for auth-sign-in.
// FLOW: PublicAuthSignInService -> public-auth-sign-in-token.helper.ts

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  PUBLIC_AUTH_ACCESS_TOKEN_TTL_MINUTES,
  PUBLIC_AUTH_REFRESH_TOKEN_TTL_DAYS,
  type PublicAuthRole,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import type { PublicAuthSignInSessionDomain } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in.domain.js';
import {
  PublicAuthSignInTransactionFailedException,
  PublicAuthSignInValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface SignedAccessTokenInput {
  readonly sub: string;
  readonly sid: string;
  readonly email: string;
  readonly role: string;
  readonly ttlMinutes: number;
  readonly libraryId?: string;
  readonly branchId?: string;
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

export type VerifiedRefreshClaims = {
  readonly valid: true;
  readonly sub: string;
  readonly sid: string;
  readonly jti: string;
  readonly role: string;
} | {
  readonly valid: false;
  readonly reason: 'EXPIRED' | 'INVALID';
};

/** Resolves configurable short access-token TTL in minutes (bounded 1..480, default 15). */
export function resolveAccessTokenTtlMinutes(): number {
  const raw = process.env.JWT_ACCESS_TTL_MINUTES;
  if (!raw) return PUBLIC_AUTH_ACCESS_TOKEN_TTL_MINUTES;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 480) {
    return PUBLIC_AUTH_ACCESS_TOKEN_TTL_MINUTES;
  }
  return parsed;
}

/** Resolves configurable refresh-token TTL in days (bounded 1..90, default 7). */
export function resolveRefreshTokenTtlDays(): number {
  const raw = process.env.JWT_REFRESH_TTL_DAYS;
  if (!raw) return PUBLIC_AUTH_REFRESH_TOKEN_TTL_DAYS;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 90) {
    return PUBLIC_AUTH_REFRESH_TOKEN_TTL_DAYS;
  }
  return parsed;
}

/** Resolves JWT HS256 signing secret, failing closed in production when unconfigured. */
export function resolveSignInJwtSecret(configuredSecret?: string): string {
  const resolved =
    configuredSecret?.trim() ||
    process.env.JWT_SECRET?.trim() ||
    process.env.PUBLIC_AUTH_JWT_SECRET?.trim();
  if (!resolved && process.env.NODE_ENV === 'production') {
    throw new PublicAuthSignInTransactionFailedException();
  }
  return resolved || 'library-os-local-dev-jwt-secret';
}

/** Computes SHA-256 hex digest of a session refresh secret for PostgreSQL storage. */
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

/** Signs a short-lived access token bound to session and role/tenant claims. */
export function signAccessJwt(input: SignedAccessTokenInput, secret: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + input.ttlMinutes * 60;
  const roleUpper = input.role.toUpperCase();
  const claims: Record<string, unknown> = {
    tokenType: 'access',
    sub: input.sub,
    actorId: input.sub,
    userId: input.sub,
    sid: input.sid,
    sessionId: input.sid,
    email: input.email,
    role: roleUpper,
    roles: [roleUpper],
    iat: nowSec,
    exp: expSec,
    expiresAtMs: expSec * 1000,
  };
  if (input.libraryId) claims.libraryId = input.libraryId;
  if (input.branchId) claims.branchId = input.branchId;
  return signHs256Jwt(claims, secret);
}

/** Signs a rotation-tracked refresh token bound to `user_sessions.session_token_hash = sha256(jti)`. */
export function signRefreshJwt(input: SignedRefreshTokenInput, secret: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + input.ttlDays * 86400;
  const claims: Record<string, unknown> = {
    tokenType: 'refresh',
    sub: input.sub,
    sid: input.sid,
    jti: input.jti,
    role: input.role.toLowerCase(),
    iat: nowSec,
    exp: expSec,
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
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { valid: false, reason: 'INVALID' };
  }

  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return { valid: false, reason: 'INVALID' };
  }

  if (claims.tokenType !== 'refresh') return { valid: false, reason: 'INVALID' };
  if (typeof claims.exp !== 'number' || !Number.isFinite(claims.exp)) return { valid: false, reason: 'INVALID' };
  if (claims.exp * 1000 <= Date.now()) return { valid: false, reason: 'EXPIRED' };

  const sub = typeof claims.sub === 'string' ? claims.sub : '';
  const sid = typeof claims.sid === 'string' ? claims.sid : '';
  const jti = typeof claims.jti === 'string' ? claims.jti : '';
  const role = typeof claims.role === 'string' ? claims.role.toLowerCase() : '';
  if (!sub || !sid || !jti || !role) return { valid: false, reason: 'INVALID' };

  return { valid: true, sub, sid, jti, role };
}

/** Validates an optional UUIDv4 Idempotency-Key header. */
export function validateSignInIdempotencyHeader(idempotencyKey?: string): string | null {
  const trimmed = idempotencyKey?.trim();
  if (trimmed && !UUID_V4_RE.test(trimmed)) {
    throw new PublicAuthSignInValidationException('Idempotency-Key must be a valid UUIDv4', {
      idempotencyKey: ['Idempotency-Key must be a valid UUIDv4'],
    });
  }
  return trimmed || null;
}

/** Validates a class-validator DTO with strict whitelisting. */
export function validateSignInDto<T extends object>(cls: new () => T, rawInput: unknown, fallbackMessage: string): T {
  if (!rawInput || typeof rawInput !== 'object') {
    throw new PublicAuthSignInValidationException(fallbackMessage);
  }
  const dto = plainToInstance(cls, rawInput);
  const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
  if (errors.length > 0) {
    const fieldErrors: Record<string, string[]> = {};
    for (const err of errors) {
      fieldErrors[err.property] = Object.values(err.constraints ?? {});
    }
    throw new PublicAuthSignInValidationException(
      errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '),
      fieldErrors,
    );
  }
  return dto;
}

/** Issues a paired short-lived access token + rotation-tracked refresh token domain record. */
export function issueSessionTokenPair(
  input: {
    userId: string;
    sessionId: string;
    email: string;
    displayName: string;
    role: PublicAuthRole;
    libraryId?: string;
    branchId?: string;
    idempotencyKey: string | null;
    mustChangePassword: boolean;
  },
  secret: string,
): {
  sessionDomain: PublicAuthSignInSessionDomain;
  sessionTokenHash: string;
  refreshExpiresAt: string;
} {
  const accessTtlMinutes = resolveAccessTokenTtlMinutes();
  const refreshTtlDays = resolveRefreshTokenTtlDays();
  const jti = randomBytes(32).toString('hex');
  const sessionTokenHash = hashSessionSecret(jti);
  const nowMs = Date.now();
  const accessExpiresAt = new Date(nowMs + accessTtlMinutes * 60_000).toISOString();
  const refreshExpiresAt = new Date(nowMs + refreshTtlDays * 86_400_000).toISOString();

  const accessToken = signAccessJwt(
    {
      sub: input.userId,
      sid: input.sessionId,
      email: input.email,
      role: input.role,
      ttlMinutes: accessTtlMinutes,
      libraryId: input.libraryId,
      branchId: input.branchId,
    },
    secret,
  );
  const refreshToken = signRefreshJwt(
    {
      sub: input.userId,
      sid: input.sessionId,
      jti,
      role: input.role,
      ttlDays: refreshTtlDays,
      libraryId: input.libraryId,
      branchId: input.branchId,
    },
    secret,
  );

  return {
    sessionDomain: {
      sessionId: input.sessionId,
      accessToken,
      refreshToken,
      userId: input.userId,
      email: input.email,
      displayName: input.displayName,
      role: input.role,
      expiresAt: accessExpiresAt,
      refreshExpiresAt,
      idempotencyKey: input.idempotencyKey,
      mustChangePassword: input.mustChangePassword,
    },
    sessionTokenHash,
    refreshExpiresAt,
  };
}
