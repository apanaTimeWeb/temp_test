import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { StatusCodes } from 'http-status-codes';
import type { AdmittedStudentInfo } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionSuccessBanner';

const INR_RUPEES_FORMATTER = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatAdmissionInr = (rupees: number): string => INR_RUPEES_FORMATTER.format(Number.isFinite(rupees) ? rupees : 0);

/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatAdmissionLocalIsoDate(date: Date = new Date()): string {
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
export function formatAdmissionIstIsoDate(date: Date = new Date()): string {
  return IST_DATE_FMT.format(date);
}

/** True only for client-actionable 4xx responses (excludes 401, 5xx, and schema errors). */
export function isAdmissionActionable4xx(statusCode?: number, errorCode?: string): boolean {
  if (typeof statusCode !== 'number') return false;
  if (statusCode < StatusCodes.BAD_REQUEST || statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return false;
  if (statusCode === StatusCodes.UNAUTHORIZED) return false;
  const code = (errorCode ?? '').toUpperCase();
  if (code === 'INVALID_RESPONSE_SCHEMA') return false;
  return true;
}

export type NewAdmissionErrorKey =
  | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT'
  | 'QUOTA_LIMIT_EXCEEDED' | 'SUBSCRIPTION_SUSPENDED' | 'SUBSCRIPTION_EXPIRED'
  | 'VALIDATION_FAILED' | 'RATE_LIMITED' | 'SERVER_ERROR' | 'LOAD_FAILED' | 'SUBMIT_FAILED';

/** Maps backend HTTP status / dotted errorCode to a localized admission error key. */
export function resolveAdmissionErrorKey(statusCode: number | undefined, errorCode: string | undefined, fallback: 'LOAD_FAILED' | 'SUBMIT_FAILED'): NewAdmissionErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (code === 'QUOTA.LIMIT.EXCEEDED') return 'QUOTA_LIMIT_EXCEEDED';
  if (code === 'QUOTA.SUBSCRIPTION.SUSPENDED') return 'SUBSCRIPTION_SUSPENDED';
  if (code === 'QUOTA.SUBSCRIPTION.EXPIRED') return 'SUBSCRIPTION_EXPIRED';
  if (statusCode === StatusCodes.UNAUTHORIZED || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === StatusCodes.FORBIDDEN || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === StatusCodes.NOT_FOUND || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === StatusCodes.CONFLICT || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === StatusCodes.BAD_REQUEST || code.includes('VALIDATION')) return 'VALIDATION_FAILED';
  if (statusCode === StatusCodes.TOO_MANY_REQUESTS || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR)) return 'SERVER_ERROR';
  return fallback;
}

/** Extracts safe user-facing validation details from actionable 4xx ApiFailure only. */
export function extractSafeAdmissionServerError(res: {
  message?: unknown;
  validationErrors?: unknown;
  statusCode?: number;
  errorCode?: string;
}): string | undefined {
  if (!isAdmissionActionable4xx(res.statusCode, res.errorCode)) return undefined;
  const sentinel = '__UNSAFE_ADMISSION_ERR__';
  if (Array.isArray(res.validationErrors) && res.validationErrors.length > 0) {
    const first = res.validationErrors[0] as { field?: unknown; message?: unknown } | undefined;
    const safeFirst = resolveSafeApiErrorMessage(first?.message, res.statusCode, sentinel);
    if (safeFirst !== sentinel) {
      const field = typeof first?.field === 'string' && first.field !== 'request' ? `${first.field}: ` : '';
      return `${field}${safeFirst}`;
    }
  }
  const safeMsg = resolveSafeApiErrorMessage(res.message, res.statusCode, sentinel);
  return safeMsg !== sentinel ? safeMsg : undefined;
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextAdmissionIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}

export interface EnquiryConversionPrefill { name?: string; phone?: string; shift?: string; notes?: string; enquiryId?: string; }

export interface PersistAdmissionInput {
  studentData: AdmittedStudentInfo; generatedSmartId: string; finalPayable: number;
  amountPaidNum: number; balanceDue: number; isPartial: boolean; secDepositNum: number;
  expectedDueDate: string; promiseRemarks?: string; referredBy?: string;
}

export function persistCompletedAdmission(input: PersistAdmissionInput): void {
  if (typeof window === 'undefined') return;
  const { studentData } = input;
  try {
    // Emit in-memory UI refresh signal only; PostgreSQL is the sole persistence store (FE Rule 15F.8).
    window.dispatchEvent(new CustomEvent('manager_member_admitted', { detail: studentData }));
  } catch { /* Event dispatch fallback */ }
}
