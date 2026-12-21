/** Module-owned constants for manager attendance_absentee_report aligned with backend DTOs. */

export const MANAGER_ATTENDANCE_ABSENTEE_LIMITS = {
  MIN_DAYS_MIN: 1,
  MIN_DAYS_MAX: 365,
  PAGE_LIMIT_MAX: 100,
  NOTIFY_MESSAGE_MAX: 500,
  LEAVE_REASON_MAX: 255,
  LEAVE_DURATION_MAX: 64,
  SEARCH_MAX: 100,
  TEMPLATE_MAX: 500,
  DEBOUNCE_MS: 300,
  CRITICAL_DAYS: 7,
  MODERATE_DAYS: 3,
} as const;

export const MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS = {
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

export const ABSENTEE_SHIFT_KEYS = ['All', 'Morning', 'Afternoon', 'Evening', 'Night', 'Full Day'] as const;
export const ABSENTEE_THRESHOLD_KEYS = ['3', '5', '7', 'all'] as const;
export const ABSENTEE_ALERT_FILTER_KEYS = ['all', 'pending', 'notified'] as const;
export const ABSENTEE_LEAVE_FILTER_KEYS = ['all', 'unexcused_risk', 'on_leave'] as const;
export const ABSENTEE_TIME_HORIZON_KEYS = ['all', 'today', 'this_week', 'this_month', 'custom'] as const;
