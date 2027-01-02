// RESPONSIBILITY: Pure tenant-timezone formatting, inclusive day-count, badge, and safe 4xx API error helpers for attendance_staff (U29-B02).

import { STAFF_ATTENDANCE_TIMEZONE } from '@/app/frontend_manager/manager_attendance/attendance_staff/constants/ManagerAttendanceStaffConstants';
import { ApiResponseError } from '@/lib/apiSchema';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

/**
 * Formats an ISO/timestamptz punch timestamp into HH:mm in the tenant IANA timezone (default IST).
 * Prevents raw UTC substring 5h30m display drift.
 */
export function formatStaffPunchTime(
  rawIso: string | null | undefined,
  timeZone: string = STAFF_ATTENDANCE_TIMEZONE,
): string {
  if (!rawIso) return '—';
  const normalized = rawIso.includes(' ') && !rawIso.includes('T')
    ? rawIso.replace(' ', 'T').replace(/\+00$/, 'Z')
    : rawIso;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(parsed)
    .replace(/^24:/, '00:');
}

export function todayTenantIsoDate(
  now: Date = new Date(),
  timeZone: string = STAFF_ATTENDANCE_TIMEZONE,
): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);
}

export function computeInclusiveLeaveDays(fromDate: string, toDate: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) return 0;
  const fromMs = Date.parse(`${fromDate}T00:00:00Z`);
  const toMs = Date.parse(`${toDate}T00:00:00Z`);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || fromMs > toMs) return 0;
  return Math.round((toMs - fromMs) / 86_400_000) + 1;
}

export function getStaffStatusBadgeClass(status: string | null | undefined): string {
  const s = String(status ?? '').toUpperCase();
  if (s === 'PRESENT' || s === 'APPROVED') return 'border-success bg-success-bg text-success-text';
  if (s === 'LATE' || s === 'PENDING') return 'border-warning bg-warning-bg text-warning-text';
  if (s === 'ABSENT' || s === 'REJECTED') return 'border-danger bg-danger-bg text-danger-text';
  if (s === 'ON_LEAVE') return 'border-info bg-info-bg text-info-text';
  return 'border-border bg-surface-highlight text-text-secondary';
}

export function resolveStaffApiErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof ApiResponseError)) return fallback;
  if (typeof err.statusCode === 'number' && (err.statusCode === 401 || err.statusCode < 400 || err.statusCode >= 500)) {
    return fallback;
  }
  return resolveSafeApiErrorMessage(err.message, err.statusCode, fallback);
}
