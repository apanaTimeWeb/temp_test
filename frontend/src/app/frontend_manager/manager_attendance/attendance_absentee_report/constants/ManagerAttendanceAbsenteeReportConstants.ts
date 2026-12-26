/** Module-owned constants for manager attendance_absentee_report aligned with backend DTOs. */
import { StatusCodes } from 'http-status-codes';

export const MANAGER_ATTENDANCE_ABSENTEE_LIMITS = {
  MIN_DAYS_MIN: 1,
  MIN_DAYS_MAX: 365,
  PAGE_LIMIT_MAX: 100,
  MAX_PAGES: 20,
  NOTIFY_MESSAGE_MAX: 500,
  LEAVE_REASON_MAX: 255,
  LEAVE_DURATION_MAX: 64,
  PHONE_E164_MAX: 15,
  SEARCH_MAX: 100,
  TEMPLATE_MAX: 500,
  DEBOUNCE_MS: 300,
  CRITICAL_DAYS: 7,
  MODERATE_DAYS: 3,
} as const;

export const MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS = {
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  CONFLICT: StatusCodes.CONFLICT,
  UNPROCESSABLE_ENTITY: StatusCodes.UNPROCESSABLE_ENTITY,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
  SERVICE_UNAVAILABLE: StatusCodes.SERVICE_UNAVAILABLE,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ABSENTEE_SHIFT_KEYS = ['All', 'Morning', 'Afternoon', 'Evening', 'Night', 'Full Day'] as const;
export const ABSENTEE_THRESHOLD_KEYS = ['3', '5', '7', 'all'] as const;
export const ABSENTEE_ALERT_FILTER_KEYS = ['all', 'pending', 'notified'] as const;
export const ABSENTEE_LEAVE_FILTER_KEYS = ['all', 'unexcused_risk', 'on_leave'] as const;
export const ABSENTEE_TIME_HORIZON_KEYS = ['all', 'today', 'this_week', 'this_month', 'custom'] as const;
