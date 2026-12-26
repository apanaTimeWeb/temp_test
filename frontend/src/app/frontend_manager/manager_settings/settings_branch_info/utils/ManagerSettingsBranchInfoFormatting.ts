import { StatusCodes } from 'http-status-codes';
/** Typed branch-info API error, localized error-key mapping, and payload-fingerprinted idempotency keys. */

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
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= 500)) {
    return 'SERVER_ERROR';
  }
  return 'GENERIC_BODY';
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextBranchInfoIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}
