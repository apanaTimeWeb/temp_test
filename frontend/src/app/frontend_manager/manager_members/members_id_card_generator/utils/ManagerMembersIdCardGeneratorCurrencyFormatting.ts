import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { StatusCodes } from 'http-status-codes';
const supportedCurrencies = typeof Intl !== 'undefined' && typeof (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf === 'function'
  ? new Set<string>((Intl as unknown as { supportedValuesOf: (key: string) => string[] }).supportedValuesOf('currency'))
  : null;

/** Formats a minor-unit integer from an API/fixture using the active locale. */
export function formatManagerIdCardGeneratorCurrency(amountMinor: number, currency: string, locale: string): string {
  if (!Number.isFinite(amountMinor)) return '—';
  if (supportedCurrencies && !supportedCurrencies.has(currency.toUpperCase())) return '—';
  try {
    const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
    const divisor = 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2);
    return formatter.format(amountMinor / divisor);
  } catch {
    return '—';
  }
}

/** Converts numeric user input in major units to integer minor units. */
export function toManagerIdCardGeneratorMinorUnits(amountMajor: number, currency: string, locale: string): number {
  if (!Number.isFinite(amountMajor)) throw new RangeError('Amount must be a finite number.');
  const digits = (new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2);
  return Math.round(amountMajor * (10 ** digits));
}

/** Converts integer minor units to a major-unit number for a controlled form. */
export function fromManagerIdCardGeneratorMinorUnits(amountMinor: number, currency: string, locale: string): number {
  if (!Number.isFinite(amountMinor)) throw new RangeError('Amount must be a finite number.');
  const digits = (new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2);
  return amountMinor / (10 ** digits);
}

export function formatManagerIdCardGeneratorDate(dateValue: string, locale: string): string {
  if (!dateValue) return '—';
  const parts = dateValue.split('/');
  const iso = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : dateValue;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  let date: Date;
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return '—';
  } else {
    date = new Date(iso);
  }
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

export function formatManagerIdCardGeneratorDateTime(dateValue: string | Date, locale: string): string {
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatIdCardLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export type IdCardErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'GENERIC_BODY';

/** Maps backend HTTP status / dotted errorCode to a localized ID card error key. */
export function resolveIdCardErrorKey(statusCode?: number, errorCode?: string): IdCardErrorKey {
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

const IST_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Formats a Date as Asia/Kolkata YYYY-MM-DD for tenant business dates. */
export function formatIdCardIstIsoDate(date: Date = new Date()): string {
  return IST_DATE_FMT.format(date);
}

/** True only for client-actionable 4xx responses (excludes 401, 5xx, and schema errors). */
export function isIdCardActionable4xx(statusCode?: number, errorCode?: string): boolean {
  if (typeof statusCode !== 'number') return false;
  if (statusCode < StatusCodes.BAD_REQUEST || statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return false;
  if (statusCode === StatusCodes.UNAUTHORIZED) return false;
  const code = (errorCode ?? '').toUpperCase();
  if (code === 'INVALID_RESPONSE_SCHEMA') return false;
  return true;
}

/** Returns a safe backend message only for actionable 4xx responses, else the localized fallback. */
export function resolveSafeIdCardErrorMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: string,
): string {
  if (!isIdCardActionable4xx(statusCode, errorCode)) return fallback;
  return resolveSafeApiErrorMessage(rawMessage, statusCode, fallback);
}

/** Extracts safe statusCode/errorCode/message metadata from an unknown thrown error. */
export function extractIdCardErrorMeta(err: unknown): { statusCode?: number; errorCode?: string; message?: string } {
  if (typeof err !== 'object' || err === null) return {};
  const rec = err as Record<string, unknown>;
  return {
    statusCode: typeof rec.statusCode === 'number' ? rec.statusCode : typeof rec.status === 'number' ? rec.status : undefined,
    errorCode: typeof rec.errorCode === 'string' ? rec.errorCode : typeof rec.code === 'string' ? rec.code : undefined,
    message: typeof rec.message === 'string' ? rec.message : undefined,
  };
}

/** Typed request error carrying safe HTTP/errorCode metadata without raw server internals. */
export class IdCardRequestError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'IdCardRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextIdCardIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}
