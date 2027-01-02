import { StatusCodes } from 'http-status-codes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
/** Typed branch-info API error, localized error-key mapping, safe 4xx resolver, and payload-fingerprinted idempotency keys. */

export class BranchInfoApiError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'BranchInfoApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export type BranchInfoErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'GENERIC_BODY';

/** Maps HTTP status / dotted backend errorCode to a localized branch-info error key. */
export function resolveBranchInfoErrorKey(statusCode: number | undefined, errorCode: string | undefined): BranchInfoErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === StatusCodes.UNAUTHORIZED || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === StatusCodes.FORBIDDEN || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === StatusCodes.NOT_FOUND || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === StatusCodes.CONFLICT || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === StatusCodes.TOO_MANY_REQUESTS || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR)) {
    return 'SERVER_ERROR';
  }
  return 'GENERIC_BODY';
}

export function isBranchInfoActionable4xx(statusCode: number | undefined, errorCode?: string): boolean {
  return (
    typeof statusCode === 'number' &&
    statusCode >= StatusCodes.BAD_REQUEST &&
    statusCode < StatusCodes.INTERNAL_SERVER_ERROR &&
    statusCode !== StatusCodes.UNAUTHORIZED &&
    errorCode !== 'INVALID_RESPONSE_SCHEMA'
  );
}

export function resolveSafeBranchInfoErrorMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: string,
): string {
  if (!isBranchInfoActionable4xx(statusCode, errorCode)) return fallback;
  return resolveSafeApiErrorMessage(rawMessage, statusCode, fallback);
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextBranchInfoIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}

/** Formats an ISO calendar date string (YYYY-MM-DD) safely using Intl.DateTimeFormat, preserving fallback text. */
export function formatBranchInfoDate(raw: string | null | undefined, locale: string): string {
  const clean = (raw ?? '').trim();
  if (!clean) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean);
  if (!match) return clean;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return clean;
  try {
    return new Intl.DateTimeFormat(locale || 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return clean;
  }
}
