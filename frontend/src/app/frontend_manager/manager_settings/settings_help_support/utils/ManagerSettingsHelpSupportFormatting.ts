import { StatusCodes } from 'http-status-codes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
/** IST ISO date formatting, typed help-support API error, safe 4xx mapping, and fp keys. */

const IST_TIMEZONE = 'Asia/Kolkata';

export class HelpSupportApiError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'HelpSupportApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/** Formats a Date as Asia/Kolkata (IST) YYYY-MM-DD (avoiding browser/UTC day-shift). */
export function formatHelpSupportLocalIsoDate(date: Date = new Date()): string {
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

export function isHelpSupportActionable4xx(statusCode: number | undefined, errorCode?: string): boolean {
  return (
    typeof statusCode === 'number' &&
    statusCode >= StatusCodes.BAD_REQUEST &&
    statusCode < StatusCodes.INTERNAL_SERVER_ERROR &&
    statusCode !== StatusCodes.UNAUTHORIZED &&
    errorCode !== 'INVALID_RESPONSE_SCHEMA'
  );
}

export function resolveSafeHelpSupportErrorMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: string,
): string {
  if (!isHelpSupportActionable4xx(statusCode, errorCode)) return fallback;
  return resolveSafeApiErrorMessage(rawMessage, statusCode, fallback);
}

/** Formats an ISO timestamp string in Asia/Kolkata (IST) as YYYY-MM-DD HH:mm. */
export function formatHelpSupportIstTimestamp(raw: string): string {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 16).replace('T', ' ');
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
  } catch {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

export type HelpSupportErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'GENERIC_BODY';

/** Maps HTTP status / dotted backend errorCode to a localized help-support error key. */
export function resolveHelpSupportErrorKey(statusCode: number | undefined, errorCode: string | undefined): HelpSupportErrorKey {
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

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextHelpSupportIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}

/** Normalizes cross-portal support ticket categories (Manager/Admin/Superadmin) into filterable canonical keys. */
export function normalizeHelpSupportCategoryKey(raw: string | undefined | null): string {
  const clean = (raw ?? '').trim().toLowerCase();
  if (clean === 'billing' || clean === 'billing issue' || clean === 'finance') return 'billing';
  if (clean === 'technical' || clean === 'technical issue' || clean === 'tech' || clean === 'bug' || clean === 'bug report') return 'technical';
  if (clean === 'feature' || clean === 'feature request') return 'feature';
  if (clean === 'account' || clean === 'account access' || clean === 'account access issue') return 'account';
  if (clean === 'general' || clean === 'other' || clean === 'support' || clean === '') return 'general';
  return clean;
}

/** Resolves a canonical category translation key or returns null if unknown. */
export function resolveHelpSupportCategoryLabelKey(raw: string | undefined | null):
  | 'billing_payments'
  | 'technical_issue'
  | 'feature_request'
  | 'account_settings'
  | 'general_inquiry'
  | null {
  const key = normalizeHelpSupportCategoryKey(raw);
  if (key === 'billing') return 'billing_payments';
  if (key === 'technical') return 'technical_issue';
  if (key === 'feature') return 'feature_request';
  if (key === 'account') return 'account_settings';
  if (key === 'general') return 'general_inquiry';
  return null;
}
