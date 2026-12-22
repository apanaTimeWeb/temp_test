/**
 * Pure, feature-local formatters. Monetary values are stored as integer minor units.
 * Consumers must pass the active locale from next-intl; a default locale is deliberately not provided.
 */
export function formatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  if (!Number.isFinite(amountMinor)) return '—';
  try {
    const currencyFormatter = new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode });
    const fractionDigits = currencyFormatter.resolvedOptions().maximumFractionDigits ?? 2;
    const divisor = 10 ** fractionDigits;
    return currencyFormatter.format(amountMinor / divisor);
  } catch {
    return '—';
  }
}

/** Converts a user-entered major-unit amount to integer minor units before a verified API call. */
export function toMinorUnits(amountMajor: number, currencyCode: string, locale: string): number {
  if (!Number.isFinite(amountMajor)) throw new RangeError('Amount must be a finite number.');
  const fractionDigits = new Intl.NumberFormat(locale, { style: 'currency', currency: currencyCode }).resolvedOptions().maximumFractionDigits ?? 2;
  return Math.round(amountMajor * (10 ** fractionDigits));
}

export function formatDate(dateStr: string, locale: string): string {
  if (!dateStr) return '—';
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 12)
    : new Date(dateStr);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

export function formatDateTime(dateStr: string, locale: string): string {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date);
}

export type FinesErrorMessageKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'INVALID_RESPONSE_SCHEMA'
  | 'LOAD_FAILED'
  | 'WAIVE_FAILED'
  | 'COLLECT_FAILED';

const FINES_ERROR_CODE_MAP: Readonly<Record<string, FinesErrorMessageKey>> = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVER_ERROR: 'SERVER_ERROR',
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  LOAD_FAILED: 'LOAD_FAILED',
  WAIVE_FAILED: 'WAIVE_FAILED',
  COLLECT_FAILED: 'COLLECT_FAILED',
  'MANAGER.FINES.FORBIDDEN': 'FORBIDDEN',
  'MANAGER.FINES.CONFLICT': 'CONFLICT',
  'MANAGER.FINES.NOT_FOUND': 'NOT_FOUND',
  'MANAGER.FINES.DATABASE_UNAVAILABLE': 'SERVER_ERROR',
  'MANAGER.FINES.TRANSACTION_FAILED': 'SERVER_ERROR',
};

export function resolveFinesErrorKey(
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: 'LOAD_FAILED' | 'WAIVE_FAILED' | 'COLLECT_FAILED',
): FinesErrorMessageKey {
  if (errorCode && Object.hasOwn(FINES_ERROR_CODE_MAP, errorCode)) {
    return FINES_ERROR_CODE_MAP[errorCode] as FinesErrorMessageKey;
  }
  if (statusCode === 401) return 'UNAUTHORIZED';
  if (statusCode === 403) return 'FORBIDDEN';
  if (statusCode === 404) return 'NOT_FOUND';
  if (statusCode === 409) return 'CONFLICT';
  if (statusCode === 429) return 'RATE_LIMITED';
  if (typeof statusCode === 'number' && statusCode >= 500) return 'SERVER_ERROR';
  return fallback;
}
