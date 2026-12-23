/** Local ISO date formatting, localized error mapping, and payload-fingerprinted idempotency keys. */

/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatLockerLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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
  if (statusCode === 401 || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === 403 || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === 404 || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === 409 || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === 429 || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= 500)) {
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
