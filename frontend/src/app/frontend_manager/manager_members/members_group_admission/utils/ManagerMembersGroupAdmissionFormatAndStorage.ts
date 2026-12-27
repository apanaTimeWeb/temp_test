import { StatusCodes } from 'http-status-codes';
import type { RecentGroupAdmission } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_tables/ManagerMembersGroupAdmissionRecentGroupsTable';

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatGroupAdmissionInr(rupees: number): string {
  return INR_FORMATTER.format(Number.isFinite(rupees) ? rupees : 0);
}

export const INITIAL_RECENT_GROUPS: RecentGroupAdmission[] = [];

export function loadStoredGroupAdmissions(): RecentGroupAdmission[] {
  return INITIAL_RECENT_GROUPS;
}

export function persistGroupAdmissions(_updated: RecentGroupAdmission[], newBatch: RecentGroupAdmission): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent('manager_group_batch_created', { detail: newBatch }));
  } catch {
    // event fallback
  }
}

/** Formats a Date as local YYYY-MM-DD (avoiding UTC day-shift near midnight). */
export function formatGroupLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export type GroupAdmissionErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'QUOTA_LIMIT_EXCEEDED'
  | 'SUBSCRIPTION_SUSPENDED'
  | 'SUBSCRIPTION_EXPIRED'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'CREATE_FAILED';

/** Maps backend HTTP status / dotted errorCode to a localized group-admission error key. */
export function resolveGroupErrorKey(statusCode?: number, errorCode?: string): GroupAdmissionErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (code === 'QUOTA.LIMIT.EXCEEDED') return 'QUOTA_LIMIT_EXCEEDED';
  if (code === 'QUOTA.SUBSCRIPTION.SUSPENDED') return 'SUBSCRIPTION_SUSPENDED';
  if (code === 'QUOTA.SUBSCRIPTION.EXPIRED') return 'SUBSCRIPTION_EXPIRED';
  if (statusCode === StatusCodes.UNAUTHORIZED || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === StatusCodes.FORBIDDEN || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === StatusCodes.NOT_FOUND || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === StatusCodes.CONFLICT || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === StatusCodes.TOO_MANY_REQUESTS || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR)) {
    return 'SERVER_ERROR';
  }
  return 'CREATE_FAILED';
}

/** Extracts safe statusCode/errorCode metadata from an unknown thrown error. */
export function extractGroupErrorMeta(err: unknown): { statusCode?: number; errorCode?: string } {
  if (typeof err !== 'object' || err === null) return {};
  const rec = err as Record<string, unknown>;
  return {
    statusCode: typeof rec.statusCode === 'number' ? rec.statusCode : typeof rec.status === 'number' ? rec.status : undefined,
    errorCode: typeof rec.errorCode === 'string' ? rec.errorCode : typeof rec.code === 'string' ? rec.code : undefined,
  };
}

/** Reuses an idempotency key for identical fingerprints and mints a fresh one on change. */
export function nextGroupIdempotencyKey(ref: { current: { fp: string; key: string } | null }, fp: string, mint: () => string): string {
  if (ref.current?.fp === fp) return ref.current.key;
  const key = mint();
  ref.current = { fp, key };
  return key;
}
