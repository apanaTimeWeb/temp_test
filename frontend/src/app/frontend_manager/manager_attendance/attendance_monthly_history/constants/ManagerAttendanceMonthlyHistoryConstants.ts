// RESPONSIBILITY: Domain constants, HTTP status map, DTO limits, and dynamic month helpers for monthly attendance history.

export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
} as const;

export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS = {
  SMART_ID_MAX: 64,
  SEARCH_MAX: 100,
  PAGE_LIMIT_MAX: 100,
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
] as const;

export const ATTENDANCE_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function getCurrentMonthId(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function buildMonthOptionIds(
  referenceDate: Date = new Date(),
  count: number = MANAGER_ATTENDANCE_MONTHLY_HISTORY_LIMITS.DEFAULT_MONTH_COUNT,
): string[] {
  const safeCount = Math.max(1, Math.min(12, Math.floor(count)));
  const ids: string[] = [];
  for (let offset = 0; offset < safeCount; offset += 1) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - offset, 1);
    ids.push(getCurrentMonthId(d));
  }
  return ids;
}
