/** Module-owned constants for manager attendance_daily aligned with backend DTOs. */
import { StatusCodes } from 'http-status-codes';

export const MANAGER_ATTENDANCE_DAILY_LIMITS = {
  BULK_MIN: 1,
  BULK_MAX: 200,
  TIME_MAX: 16,
  METHOD_MAX: 32,
  LEAVE_REASON_MAX: 255,
  PAGE_LIMIT_MAX: 100,
  MAX_ROSTER_PAGES: 20,
  SEARCH_MAX: 100,
  DEBOUNCE_MS: 300,
  CONSECUTIVE_ABSENT_ALERT: 3,
} as const;

export const MANAGER_ATTENDANCE_DAILY_HTTP_STATUS = {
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
