import { StatusCodes } from 'http-status-codes';
import { parseAlumniRupeesToMinor } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniMoney';
/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatAlumniLocalIsoDate(date: Date = new Date()): string {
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
export function formatAlumniIstIsoDate(date: Date = new Date()): string {
  return IST_DATE_FMT.format(date);
}

/** True only for client-actionable 4xx responses (excludes 401, 5xx, and schema errors). */
export function isAlumniActionable4xx(statusCode?: number, errorCode?: string): boolean {
  return (
    typeof statusCode === 'number' &&
    statusCode >= StatusCodes.BAD_REQUEST &&
    statusCode < StatusCodes.INTERNAL_SERVER_ERROR &&
    statusCode !== StatusCodes.UNAUTHORIZED &&
    errorCode !== 'INVALID_RESPONSE_SCHEMA'
  );
}

export type AlumniErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'LOAD_FAILED'
  | 'CREATE_FAILED'
  | 'DELETE_FAILED';

/** Maps backend HTTP status / dotted errorCode to a localized alumni error key. */
export function resolveAlumniErrorKey(
  statusCode: number | undefined,
  errorCode: string | undefined,
  fallback: 'LOAD_FAILED' | 'CREATE_FAILED' | 'DELETE_FAILED',
): AlumniErrorKey {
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
export function extractAlumniErrorMeta(err: unknown): { statusCode?: number; errorCode?: string } {
  if (typeof err !== 'object' || err === null) return {};
  const rec = err as Record<string, unknown>;
  const statusCode =
    typeof rec.statusCode === 'number'
      ? rec.statusCode
      : typeof rec.status === 'number'
        ? rec.status
        : undefined;
  const errorCode =
    typeof rec.errorCode === 'string'
      ? rec.errorCode
      : typeof rec.code === 'string'
        ? rec.code
        : undefined;
  return { statusCode, errorCode };
}

/** Typed request error carrying safe HTTP/errorCode metadata without raw server internals. */
export class AlumniRequestError extends Error {
  readonly statusCode?: number;
  readonly errorCode?: string;

  constructor(message: string, statusCode?: number, errorCode?: string) {
    super(message);
    this.name = 'AlumniRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

/** Extracts array payloads returned directly or under `{ items }`. */
export function parseAlumniArrayPayload(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items;
  }
  return [];
}

/** Builds the create payload with exact minor-unit deposit amount. */
export function toAlumniCreatePayload(row: {
  id: string; memberId?: string; leftDate: string; duration: string; exam: string;
  currentStatus: string; designation?: string; testimonial?: string;
  depositSettlementStatus?: string; depositAmount?: number; depositAmountMinor?: number;
}): Record<string, unknown> {
  const minorUnits =
    typeof row.depositAmountMinor === 'number' && Number.isFinite(row.depositAmountMinor) && row.depositAmountMinor > 0
      ? Math.trunc(row.depositAmountMinor)
      : typeof row.depositAmount === 'number' && row.depositAmount > 0
        ? parseAlumniRupeesToMinor(row.depositAmount)
        : undefined;
  return {
    memberId: row.memberId ?? row.id,
    leftDate: row.leftDate,
    duration: row.duration,
    exam: row.exam,
    currentStatus: row.currentStatus,
    ...(row.designation ? { designation: row.designation } : {}),
    ...(row.testimonial ? { testimonial: row.testimonial } : {}),
    ...(row.depositSettlementStatus ? { depositSettlementStatus: row.depositSettlementStatus } : {}),
    ...(minorUnits !== undefined ? { depositAmountMinor: minorUnits } : {}),
  };
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextAlumniIdempotencyKey(
  ref: { current: { fp: string; key: string } | null },
  fp: string,
  mint: () => string,
): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}
