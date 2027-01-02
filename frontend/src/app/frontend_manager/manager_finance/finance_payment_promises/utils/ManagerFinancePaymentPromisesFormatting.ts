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

export function formatPaymentPromisesLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatPaymentPromisesIstIsoDate(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export type PromiseErrorMessageKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'LOAD_FAILED'
  | 'CREATE_FAILED'
  | 'UPDATE_FAILED'
  | 'MARK_PAID_FAILED';

const PTP_ERROR_CODE_MAP: Readonly<Record<string, PromiseErrorMessageKey>> = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVER_ERROR: 'SERVER_ERROR',
  'MANAGER.PTP.FORBIDDEN': 'FORBIDDEN',
  'MANAGER.PTP.CONFLICT': 'CONFLICT',
  'MANAGER.PTP.NOT_FOUND': 'NOT_FOUND',
  'MANAGER.PTP.DATABASE_UNAVAILABLE': 'SERVER_ERROR',
  'MANAGER.PTP.TRANSACTION_FAILED': 'SERVER_ERROR',
};

import { StatusCodes } from 'http-status-codes';

export function resolvePaymentPromisesErrorKey(
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: 'LOAD_FAILED' | 'CREATE_FAILED' | 'UPDATE_FAILED' | 'MARK_PAID_FAILED',
): PromiseErrorMessageKey {
  if (errorCode && Object.hasOwn(PTP_ERROR_CODE_MAP, errorCode)) {
    return PTP_ERROR_CODE_MAP[errorCode] as PromiseErrorMessageKey;
  }
  if (statusCode === StatusCodes.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === StatusCodes.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === StatusCodes.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === StatusCodes.CONFLICT) return 'CONFLICT';
  if (statusCode === StatusCodes.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return 'SERVER_ERROR';
  return fallback;
}
