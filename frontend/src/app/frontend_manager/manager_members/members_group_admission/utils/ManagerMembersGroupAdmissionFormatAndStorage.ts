import type { RecentGroupAdmission } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_tables/ManagerMembersGroupAdmissionRecentGroupsTable';
import { readBrowserStorageItem, writeBrowserStorageItem } from '@/lib/browserStorage';

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatGroupAdmissionInr(rupees: number): string {
  return INR_FORMATTER.format(Number.isFinite(rupees) ? rupees : 0);
}

export const GROUP_SHIFT_OPTIONS = [
  'Morning (06:00 AM – 02:00 PM)',
  'Evening (02:00 PM – 10:00 PM)',
  'Night (10:00 PM – 06:00 AM)',
  'Full Day (06:00 AM – 10:00 PM)',
  'Dual Shift (Morning + Evening)',
  'Dual Shift (Evening + Night)',
];

export function getGroupPlanOptions(): string[] {
  return [
    `Basic Monthly (${formatGroupAdmissionInr(1000)}/mo)`,
    `Pro Monthly (${formatGroupAdmissionInr(1500)}/mo)`,
    `Quarterly Standard (${formatGroupAdmissionInr(2700)}/qtr)`,
    `Half-Yearly Saver (${formatGroupAdmissionInr(5000)}/half-yr)`,
    `Annual Elite (${formatGroupAdmissionInr(9500)}/yr)`,
  ];
}

export const INITIAL_RECENT_GROUPS: RecentGroupAdmission[] = [];

export function loadStoredGroupAdmissions(): RecentGroupAdmission[] {
  if (typeof window === 'undefined') return INITIAL_RECENT_GROUPS;
  try {
    const raw = readBrowserStorageItem('manager_group_admissions');
    if (raw.available && raw.value) {
      const parsed = JSON.parse(raw.value);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // storage fallback
  }
  return INITIAL_RECENT_GROUPS;
}

export function persistGroupAdmissions(updated: RecentGroupAdmission[], newBatch: RecentGroupAdmission): void {
  if (typeof window === 'undefined') return;
  try {
    writeBrowserStorageItem('manager_group_admissions', JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('manager_group_batch_created', { detail: newBatch }));
  } catch {
    // storage fallback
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
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'CREATE_FAILED';

/** Maps backend HTTP status / dotted errorCode to a localized group-admission error key. */
export function resolveGroupErrorKey(statusCode?: number, errorCode?: string): GroupAdmissionErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === 401 || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED';
  if (statusCode === 403 || code.includes('FORBIDDEN')) return 'FORBIDDEN';
  if (statusCode === 404 || code.includes('NOT_FOUND')) return 'NOT_FOUND';
  if (statusCode === 409 || code.includes('CONFLICT')) return 'CONFLICT';
  if (statusCode === 429 || code.includes('RATE_LIMIT')) return 'RATE_LIMITED';
  if (code.includes('DATABASE_UNAVAILABLE') || code.includes('TRANSACTION_FAILED') || (statusCode !== undefined && statusCode >= 500)) {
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
