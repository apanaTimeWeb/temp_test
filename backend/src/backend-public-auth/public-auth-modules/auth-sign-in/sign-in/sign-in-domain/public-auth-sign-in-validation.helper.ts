// RESPONSIBILITY: DTO validation, UUIDv4 idempotency/request-id header checks, and lock-key helpers.
// FLOW: Sign-in controller & services -> public-auth-sign-in-validation.helper.ts

import { randomUUID } from 'node:crypto';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { PublicAuthSignInValidationException } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Reconciles primary `Idempotency-Key` and alternate `X-Idempotency-Key` headers safely. */
export function resolveSignInIdempotencyHeaders(
  idempotencyKey?: string,
  xIdempotencyKey?: string,
): string | undefined {
  const primary = idempotencyKey === undefined ? undefined : idempotencyKey.trim();
  const alternate = xIdempotencyKey === undefined ? undefined : xIdempotencyKey.trim();
  if (primary !== undefined && alternate !== undefined && primary !== alternate) {
    throw new PublicAuthSignInValidationException('Conflicting Idempotency-Key headers', {
      idempotencyKey: ['Idempotency-Key and X-Idempotency-Key must match when both are provided'],
    });
  }
  return primary !== undefined ? primary : alternate;
}

/** Validates an optional UUIDv4 Idempotency-Key header, rejecting blank/whitespace values. */
export function validateSignInIdempotencyHeader(idempotencyKey?: string): string | null {
  if (idempotencyKey === undefined) return null;
  const trimmed = idempotencyKey.trim();
  if (!trimmed || !UUID_V4_RE.test(trimmed)) {
    throw new PublicAuthSignInValidationException('Idempotency-Key must be a valid UUIDv4', {
      idempotencyKey: ['Idempotency-Key must be a valid UUIDv4'],
    });
  }
  return trimmed;
}

/** Preserves caller UUIDv4 correlation IDs or generates a new UUIDv4. */
export function resolveSignInRequestId(candidate?: string): string {
  const trimmed = candidate?.trim();
  return trimmed && UUID_V4_RE.test(trimmed) ? trimmed : randomUUID();
}

/** Validates a class-validator DTO with strict whitelisting and non-whitelisted rejection. */
export function validateSignInDto<T extends object>(
  cls: new () => T,
  rawInput: unknown,
  fallbackMessage: string,
): T {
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

/** Returns deterministically sorted advisory lock keys to prevent cross-request deadlocks. */
export function sortSignInLockKeys(keys: readonly string[]): string[] {
  return [...new Set(keys.filter((k) => k.trim().length > 0))].sort((a, b) => a.localeCompare(b));
}
