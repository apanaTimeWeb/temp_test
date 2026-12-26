// RESPONSIBILITY: Domain constants, StatusCodes HTTP map, DTO limits, and tenant-TZ month helpers for monthly attendance history.
import { StatusCodes } from 'http-status-codes';

export const DEFAULT_MONTHLY_HISTORY_TIMEZONE = 'Asia/Kolkata';

export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS = {
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
} as const;

export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS = {
  SMART_ID_MAX: 64,
  SEARCH_MAX: 100,
  PAGE_LIMIT_MAX: 100,
  MAX_PAGES: 20,
  DEFAULT_MONTH_COUNT: 3,
  DEBOUNCE_MS: 300,
  ATTENDANCE_HIGH_RATE: 90,
  ATTENDANCE_GOOD_RATE: 85,
  ATTENDANCE_LOW_RATE: 75,
  ATTENDANCE_WARNING_RATE: 70,
} as const;

export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_SHIFT_FILTERS = [
  'All',
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
  'Full Day',
] as const;

export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_STATUS_FILTERS = [
  'all',
  'present',
  'absent',
  'late',
  'leave',
] as const;

export const ATTENDANCE_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function getCurrentMonthId(referenceDate: Date = new Date()): string {
  const formatted = new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_MONTHLY_HISTORY_TIMEZONE }).format(referenceDate);
  return formatted.slice(0, 7);
}

export function buildMonthOptionIds(
  referenceDate: Date = new Date(),
  count: number = MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.DEFAULT_MONTH_COUNT,
): string[] {
  const safeCount = Math.max(1, Math.min(12, Math.floor(count)));
  const current = getCurrentMonthId(referenceDate);
  const [y, m] = current.split('-').map(Number);
  const ids: string[] = [];
  for (let offset = 0; offset < safeCount; offset += 1) {
    const d = new Date(Date.UTC(y, m - 1 - offset, 15));
    ids.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return ids;
}
