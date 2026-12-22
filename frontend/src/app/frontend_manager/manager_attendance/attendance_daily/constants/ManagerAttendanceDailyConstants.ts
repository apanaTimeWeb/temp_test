/** Module-owned constants for manager attendance_daily aligned with backend DTOs. */

export const MANAGER_ATTENDANCE_DAILY_LIMITS = {
  BULK_MIN: 1,
  BULK_MAX: 200,
  TIME_MAX: 16,
  METHOD_MAX: 32,
  LEAVE_REASON_MAX: 255,
  PAGE_LIMIT_MAX: 100,
  SEARCH_MAX: 100,
  DEBOUNCE_MS: 300,
  CONSECUTIVE_ABSENT_ALERT: 3,
} as const;

export const MANAGER_ATTENDANCE_DAILY_HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
} as const;

export const DAILY_SHIFT_KEYS = ['All', 'Morning', 'Afternoon', 'Evening', 'Night', 'Full Day'] as const;
export const DAILY_VALID_BACKEND_STATUSES = [
  'PRESENT',
  'ABSENT',
  'LATE',
  'ON_LEAVE',
  'CHECKED_IN',
  'CHECKED_OUT',
  'OVERSTAY',
] as const;
