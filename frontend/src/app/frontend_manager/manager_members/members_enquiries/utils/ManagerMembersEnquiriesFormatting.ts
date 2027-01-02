import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { StatusCodes } from 'http-status-codes';
/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatEnquiriesLocalIsoDate(date: Date = new Date()): string {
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
export function formatEnquiriesIstIsoDate(date: Date = new Date()): string {
  return IST_DATE_FMT.format(date);
}

export type EnquiriesErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'BRANCH_REQUIRED'
  | 'LOAD_FAILED'
  | 'CREATE_FAILED'
  | 'UPDATE_FAILED'
  | 'DELETE_FAILED';

/** Maps backend HTTP status / dotted errorCode to a localized enquiries error key. */
export function resolveEnquiriesErrorKey(
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: 'LOAD_FAILED' | 'CREATE_FAILED' | 'UPDATE_FAILED' | 'DELETE_FAILED',
): EnquiriesErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === StatusCodes.UNAUTHORIZED || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === StatusCodes.FORBIDDEN || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === StatusCodes.NOT_FOUND || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === StatusCodes.CONFLICT || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === StatusCodes.TOO_MANY_REQUESTS || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR)) {
    return 'SERVER_ERROR';
  }
  return fallback;
}

/** Extracts safe statusCode/errorCode metadata from an unknown thrown error. */
export function extractEnquiriesErrorMeta(err: unknown): { statusCode?: number; errorCode?: string; message?: string } {
  if (typeof err !== 'object' || err === null) return {};
  const rec = err as Record<string, unknown>;
  const statusCode =
    typeof rec.statusCode === 'number' ? rec.statusCode : typeof rec.status === 'number' ? rec.status : undefined;
  const errorCode =
    typeof rec.errorCode === 'string' ? rec.errorCode : typeof rec.code === 'string' ? rec.code : undefined;
  const message = typeof rec.message === 'string' ? rec.message.trim() : undefined;
  return { statusCode, errorCode, message };
}

/** Returns a safe, human-readable 4xx backend message (excluding 401, 5xx, SQL/stack/schema errors), else a localized fallback. */
export function resolveSafeEnquiriesErrorMessage(
  err: unknown,
  tErrors: (key: EnquiriesErrorKey) => string,
  fallback: 'LOAD_FAILED' | 'CREATE_FAILED' | 'UPDATE_FAILED' | 'DELETE_FAILED',
): string {
  const meta = extractEnquiriesErrorMeta(err);
  const localizedFallback = tErrors(resolveEnquiriesErrorKey(meta.statusCode, meta.errorCode, fallback));
  const isActionable4xx =
    typeof meta.statusCode === 'number' &&
    meta.statusCode >= StatusCodes.BAD_REQUEST &&
    meta.statusCode < StatusCodes.INTERNAL_SERVER_ERROR &&
    meta.statusCode !== StatusCodes.UNAUTHORIZED &&
    meta.errorCode !== 'INVALID_RESPONSE_SCHEMA';
  if (!isActionable4xx) return localizedFallback;
  return resolveSafeApiErrorMessage(meta.message, meta.statusCode, localizedFallback);
}

/** Typed request error carrying safe HTTP/errorCode metadata without raw server internals. */
export class EnquiriesRequestError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'EnquiriesRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextEnquiriesIdempotencyKey(
  ref: { current: { fp: string; key: string } | null },
  fp: string,
  mint: () => string,
): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}
