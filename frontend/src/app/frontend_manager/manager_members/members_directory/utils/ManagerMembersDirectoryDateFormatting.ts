import { StatusCodes } from 'http-status-codes';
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

const IST_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Formats a Date as Asia/Kolkata YYYY-MM-DD for tenant business date bounds. */
export function formatDirectoryIstIsoDate(date: Date = new Date()): string {
  return IST_DATE_FMT.format(date);
}

/** True only for client-actionable 4xx responses (excludes 401, 5xx, and schema errors). */
export function isDirectoryActionable4xx(statusCode?: number, errorCode?: string): boolean {
  return (
    typeof statusCode === 'number' &&
    statusCode >= StatusCodes.BAD_REQUEST &&
    statusCode < StatusCodes.INTERNAL_SERVER_ERROR &&
    statusCode !== StatusCodes.UNAUTHORIZED &&
    errorCode !== 'INVALID_RESPONSE_SCHEMA'
  );
}

/** Converts a YYYY-MM-DD ISO string into UTC epoch days without local-time DST skew. */
export function localIsoToEpochDay(isoDate: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((isoDate || '').trim());
  if (!m) return null;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000);
}
export function addIsoCalendarDays(isoDate: string, days: number): string | null {
  const base = localIsoToEpochDay(isoDate);
  if (base === null || !Number.isFinite(days)) return null;
  const d = new Date((base + Math.round(days)) * 86_400_000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
export function diffIsoCalendarDays(startIso: string, endIso: string): number | null {
  const a = localIsoToEpochDay(startIso); const b = localIsoToEpochDay(endIso);
  return a === null || b === null ? null : b - a;
}

/** Checks whether expiryIso is within [0, maxDays] calendar days of local today. */
export function isExpiryWithinDays(expiryIso: string, maxDays: number): boolean {
  const todayDay = localIsoToEpochDay(formatDirectoryLocalIsoDate());
  const expiryDay = localIsoToEpochDay(expiryIso);
  if (todayDay === null || expiryDay === null) return false;
  const diffDays = expiryDay - todayDay;
  return diffDays >= 0 && diffDays <= maxDays;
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

/** Resolves ISO joinDateFrom/joinDateTo bounds from the directory time-horizon selector. */
export function resolveDirectoryJoinDateBounds(
  timeHorizon: 'all' | 'today' | 'this_week' | 'this_month' | 'custom',
  customStartDate: string,
  customEndDate: string,
  now: Date = new Date(),
): { joinDateFrom?: string; joinDateTo?: string } {
  const todayIso = formatDirectoryLocalIsoDate(now);
  if (timeHorizon === 'today') return { joinDateFrom: todayIso, joinDateTo: todayIso };
  if (timeHorizon === 'this_week') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    return { joinDateFrom: formatDirectoryLocalIsoDate(start), joinDateTo: todayIso };
  }
  if (timeHorizon === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { joinDateFrom: formatDirectoryLocalIsoDate(start), joinDateTo: todayIso };
  }
  if (timeHorizon === 'custom') {
    if (customStartDate && customEndDate && customStartDate > customEndDate) return {};
    return { ...(customStartDate ? { joinDateFrom: customStartDate } : {}), ...(customEndDate ? { joinDateTo: customEndDate } : {}) };
  }
  return {};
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
