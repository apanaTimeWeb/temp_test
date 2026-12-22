export function formatManagerMemberDirectoryCalendarDate(value: string | null | undefined, locale: string): string {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const year = Number(match[1]); const month = Number(match[2]); const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return '—';
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatDirectoryLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export type DirectoryErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'LOAD_FAILED'
  | 'UPDATE_FAILED'
  | 'EXPORT_FAILED';

/** Maps backend HTTP status / dotted errorCode to a localized directory error key. */
export function resolveDirectoryErrorKey(
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: 'LOAD_FAILED' | 'UPDATE_FAILED' | 'EXPORT_FAILED',
): DirectoryErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === 401 || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === 403 || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === 404 || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === 409 || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === 429 || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= 500)) {
    return 'SERVER_ERROR';
  }
  return fallback;
}

/** Extracts safe statusCode/errorCode metadata from an unknown thrown error. */
export function extractDirectoryErrorMeta(err: unknown): { statusCode?: number; errorCode?: string } {
  if (typeof err !== 'object' || err === null) return {};
  const rec = err as Record<string, unknown>;
  const statusCode =
    typeof rec.statusCode === 'number' ? rec.statusCode : typeof rec.status === 'number' ? rec.status : undefined;
  const errorCode =
    typeof rec.errorCode === 'string' ? rec.errorCode : typeof rec.code === 'string' ? rec.code : undefined;
  return { statusCode, errorCode };
}

/** Typed request error carrying safe HTTP/errorCode metadata without raw server internals. */
export class DirectoryRequestError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'DirectoryRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextDirectoryIdempotencyKey(
  ref: { current: { fp: string; key: string } | null },
  fp: string,
  mint: () => string,
): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}
