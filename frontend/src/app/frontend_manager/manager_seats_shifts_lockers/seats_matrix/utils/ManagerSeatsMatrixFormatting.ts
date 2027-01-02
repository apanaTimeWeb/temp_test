/** IST-aware YYYY-MM-DD formatter and safe seat-matrix error mapping & fp idempotency helpers. */
import { StatusCodes } from 'http-status-codes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

const IST_TIMEZONE = 'Asia/Kolkata';

export class SeatsMatrixApiError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'SeatsMatrixApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/** Formats a Date as Asia/Kolkata (IST) YYYY-MM-DD to avoid browser/UTC day-shift. */
export function formatMatrixLocalIsoDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}

export function isMatrixActionable4xx(statusCode: number | undefined, errorCode?: string): boolean {
  return (
    typeof statusCode === 'number' &&
    statusCode >= StatusCodes.BAD_REQUEST &&
    statusCode < StatusCodes.INTERNAL_SERVER_ERROR &&
    statusCode !== StatusCodes.UNAUTHORIZED &&
    errorCode !== 'INVALID_RESPONSE_SCHEMA'
  );
}

export function resolveSafeMatrixErrorMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: string,
): string {
  if (!isMatrixActionable4xx(statusCode, errorCode)) return fallback;
  return resolveSafeApiErrorMessage(rawMessage, statusCode, fallback);
}

export type MatrixErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'QUOTA_EXCEEDED'
  | 'SUBSCRIPTION_SUSPENDED'
  | 'SUBSCRIPTION_EXPIRED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'GENERIC_BODY';

/** Maps HTTP status / dotted backend errorCode to a localized seat-matrix error key. */
export function resolveMatrixErrorKey(statusCode: number | undefined, errorCode: string | undefined): MatrixErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (code === 'QUOTA.LIMIT.EXCEEDED') return 'QUOTA_EXCEEDED';
  if (code === 'QUOTA.SUBSCRIPTION.SUSPENDED') return 'SUBSCRIPTION_SUSPENDED';
  if (code === 'QUOTA.SUBSCRIPTION.EXPIRED') return 'SUBSCRIPTION_EXPIRED';
  if (statusCode === StatusCodes.UNAUTHORIZED || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === StatusCodes.FORBIDDEN || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === StatusCodes.NOT_FOUND || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === StatusCodes.CONFLICT || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === StatusCodes.TOO_MANY_REQUESTS || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (
    code.includes('DATABASE_UNAVAILABLE') ||
    code.includes('TRANSACTION_FAILED') ||
    (statusCode !== undefined && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR)
  ) {
    return 'SERVER_ERROR';
  }
  return 'GENERIC_BODY';
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextMatrixIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}
