import { StatusCodes } from 'http-status-codes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
/** IST ISO date formatting, typed security API error, safe 4xx mapping, and fp keys. */

const IST_TIMEZONE = 'Asia/Kolkata';

export type SecurityErrorKey =
  | 'ERR_UNAUTHORIZED'
  | 'ERR_FORBIDDEN'
  | 'ERR_NOT_FOUND'
  | 'ERR_CONFLICT'
  | 'ERR_VALIDATION'
  | 'ERR_GENERIC';

export class SecurityApiError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'SecurityApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/** Formats a Date as Asia/Kolkata (IST) YYYY-MM-DD (avoiding browser/UTC day-shift). */
export function formatSecurityLocalIsoDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function isSecurityActionable4xx(statusCode: number | undefined, errorCode?: string): boolean {
  return (
    typeof statusCode === 'number' &&
    statusCode >= StatusCodes.BAD_REQUEST &&
    statusCode < StatusCodes.INTERNAL_SERVER_ERROR &&
    statusCode !== StatusCodes.UNAUTHORIZED &&
    errorCode !== 'INVALID_RESPONSE_SCHEMA'
  );
}

export function resolveSafeSecurityErrorMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: string,
): string {
  if (!isSecurityActionable4xx(statusCode, errorCode)) return fallback;
  return resolveSafeApiErrorMessage(rawMessage, statusCode, fallback);
}

/** Maps a typed SecurityApiError/unknown failure to a symmetric locale error key. */
export function resolveSecurityErrorKey(err: unknown): SecurityErrorKey {
  const status = err instanceof SecurityApiError ? err.statusCode : undefined;
  const code = err instanceof SecurityApiError ? err.errorCode : undefined;
  if (status === StatusCodes.UNAUTHORIZED || code?.includes('UNAUTHORIZED')) return 'ERR_UNAUTHORIZED';
  if (status === StatusCodes.FORBIDDEN || code?.includes('FORBIDDEN')) return 'ERR_FORBIDDEN';
  if (status === StatusCodes.NOT_FOUND || code?.includes('NOT_FOUND')) return 'ERR_NOT_FOUND';
  if (status === StatusCodes.CONFLICT || code?.includes('CONFLICT')) return 'ERR_CONFLICT';
  if (status === StatusCodes.BAD_REQUEST || status === StatusCodes.UNPROCESSABLE_ENTITY || code?.includes('VALIDATION')) return 'ERR_VALIDATION';
  return 'ERR_GENERIC';
}

/** Lightweight non-reversible FNV-1a hex fingerprint so refs never retain raw secrets. */
export function fingerprintSecurityPayload(raw: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${raw.length}:${(h >>> 0).toString(16)}`;
}

/** Reuses the idempotency key for identical payload retries; rotates on payload change. */
export function nextSecurityIdempotencyKey(
  current: { fp: string; key: string } | null,
  fp: string,
  createKey: () => string,
): { fp: string; key: string } {
  if (current && current.fp === fp) return current;
  return { fp, key: createKey() };
}
