// RESPONSIBILITY: Runtime JWT config (via ConfigService, Rule 13) and async/sync scrypt helpers (Rule 14, 35).
// FLOW: PublicAuthSignInService / SessionRefreshService -> public-auth-sign-in-runtime.helper.ts

import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';

import {
  PUBLIC_AUTH_ACCESS_TOKEN_TTL_MINUTES,
  PUBLIC_AUTH_REFRESH_TOKEN_TTL_DAYS,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import { PublicAuthSignInTransactionFailedException } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';

import type { ConfigService } from '@nestjs/config';

const SCRYPT_SALT_BYTES = 16;
const SCRYPT_KEY_LENGTH = 64;

export interface SignInRuntimeConfig {
  readonly jwtSecret: string;
  readonly accessTtlMinutes: number;
  readonly refreshTtlDays: number;
}

/** Resolves bounded access-token TTL in minutes (1..480, default 15). */
export function resolveAccessTokenTtlMinutes(raw?: string): number {
  if (!raw) return PUBLIC_AUTH_ACCESS_TOKEN_TTL_MINUTES;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 480 ? parsed : PUBLIC_AUTH_ACCESS_TOKEN_TTL_MINUTES;
}

/** Resolves bounded refresh-token TTL in days (1..90, default 7). */
export function resolveRefreshTokenTtlDays(raw?: string): number {
  if (!raw) return PUBLIC_AUTH_REFRESH_TOKEN_TTL_DAYS;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 90 ? parsed : PUBLIC_AUTH_REFRESH_TOKEN_TTL_DAYS;
}

/** Resolves HS256 JWT secret from injected config, failing closed in production when missing. */
export function resolveSignInJwtSecret(configuredSecret?: string, nodeEnv?: string): string {
  const resolved = configuredSecret?.trim();
  if (!resolved && nodeEnv?.trim().toLowerCase() === 'production') {
    throw new PublicAuthSignInTransactionFailedException();
  }
  return resolved || 'library-os-local-dev-jwt-secret';
}

/** Reads sign-in JWT configuration exclusively from injected NestJS `ConfigService`. */
export function readSignInRuntimeConfig(configService?: ConfigService): SignInRuntimeConfig {
  const configuredSecret =
    configService?.get<string>('JWT_SECRET') || configService?.get<string>('PUBLIC_AUTH_JWT_SECRET');
  return {
    jwtSecret: resolveSignInJwtSecret(configuredSecret, configService?.get<string>('NODE_ENV')),
    accessTtlMinutes: resolveAccessTokenTtlMinutes(configService?.get<string>('JWT_ACCESS_TTL_MINUTES')),
    refreshTtlDays: resolveRefreshTokenTtlDays(configService?.get<string>('JWT_REFRESH_TTL_DAYS')),
  };
}

function deriveScryptAsync(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, SCRYPT_KEY_LENGTH, (err, derived) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derived);
    });
  });
}

/** Hashes a plaintext password synchronously as `salt:hex` (deterministic tests/seeds). */
export function hashSignInPasswordSync(password: string): string {
  const salt = randomBytes(SCRYPT_SALT_BYTES).toString('hex');
  return `${salt}:${scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString('hex')}`;
}

/** Verifies a plaintext password synchronously against a stored `salt:hex` scrypt digest. */
export function verifySignInPasswordSync(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, SCRYPT_KEY_LENGTH);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Verifies a plaintext password asynchronously without blocking the Node.js event loop. */
export async function verifySignInPasswordAsync(password: string, storedHash: string): Promise<boolean> {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actual = await deriveScryptAsync(password, salt);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
