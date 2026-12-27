import { StatusCodes } from 'http-status-codes';
/** Local ISO date formatting, typed help-support API error, localized error mapping, and fp keys. */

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

/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatHelpSupportLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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
