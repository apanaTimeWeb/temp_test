/** Local/IST ISO date formatting, business-date expiry comparison, safe 4xx error map & fp idempotency keys. */
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { StatusCodes } from 'http-status-codes';

/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatLockerLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const IST_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Formats a Date as Asia/Kolkata YYYY-MM-DD for tenant business date bounds. */
export function formatLockerIstIsoDate(date: Date = new Date()): string {
  return IST_DATE_FMT.format(date);
}

/** True only for client-actionable 4xx responses (excludes 401, 5xx, and schema errors). */
export function isLockerActionable4xx(statusCode?: number, errorCode?: string): boolean {
  if (typeof statusCode !== 'number') return false;
  if (statusCode < StatusCodes.BAD_REQUEST || statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return false;
  if (statusCode === StatusCodes.UNAUTHORIZED) return false;
  const code = (errorCode ?? '').toUpperCase();
  if (code === 'INVALID_RESPONSE_SCHEMA') return false;
  return true;
}

/** Returns a safe backend message only for actionable 4xx responses, else the localized fallback. */
export function resolveSafeLockerErrorMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: string,
): string {
  if (!isLockerActionable4xx(statusCode, errorCode)) return fallback;
  return resolveSafeApiErrorMessage(rawMessage, statusCode, fallback);
}

/** Date-only comparison against today's IST business date (never premature UTC shift). */
export function isLockerDateExpired(expiryDate?: string | null, todayIso: string = formatLockerIstIsoDate()): boolean {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}/.test(expiryDate)) return false;
  return expiryDate.slice(0, 10) < todayIso;
}

export type LockerErrorKey =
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

/** Maps HTTP status / dotted backend errorCode to a localized lockers error key. */
export function resolveLockerErrorKey(statusCode: number | undefined, errorCode: string | undefined): LockerErrorKey {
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
export function nextLockerIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}
