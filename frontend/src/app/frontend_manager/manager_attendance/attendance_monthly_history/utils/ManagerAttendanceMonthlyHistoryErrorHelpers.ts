// RESPONSIBILITY: Map HTTP status codes and API failures to safe localized message keys (never exposing raw backend text).

import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import type { ManagerAttendanceMonthlyHistoryErrorKey } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';

export class MonthlyHistoryRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;

  constructor(statusCode: number, errorCode: string) {
    super(errorCode);
    this.name = 'MonthlyHistoryRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export function resolveMonthlyHistoryErrorKey(
  statusCode?: number,
  fallback: ManagerAttendanceMonthlyHistoryErrorKey = 'LOAD_FAILED',
  errorCode?: string,
): ManagerAttendanceMonthlyHistoryErrorKey {
  const code = (errorCode ?? '').toUpperCase();
  if (statusCode === MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.UNAUTHORIZED || code === 'UNAUTHORIZED') {
    return 'UNAUTHORIZED';
  }
  if (
    statusCode === MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.FORBIDDEN ||
    code === 'FORBIDDEN' ||
    code === 'ATTENDANCE.MONTHLY_HISTORY.FORBIDDEN'
  ) {
    return 'FORBIDDEN';
  }
  if (
    statusCode === MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.NOT_FOUND ||
    code === 'NOT_FOUND' ||
    code === 'ATTENDANCE.MONTHLY_HISTORY.NOT_FOUND'
  ) {
    return 'NOT_FOUND';
  }
  if (statusCode === MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.TOO_MANY_REQUESTS || code === 'RATE_LIMITED') {
    return 'RATE_LIMITED';
  }
  if (
    code === 'ATTENDANCE.MONTHLY_HISTORY.DATABASE_UNAVAILABLE' ||
    code === 'ATTENDANCE.MONTHLY_HISTORY.TRANSACTION_FAILED' ||
    (typeof statusCode === 'number' && statusCode >= MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR)
  ) {
    return 'SERVER_ERROR';
  }
  if (
    statusCode === MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.BAD_REQUEST ||
    code === 'ATTENDANCE.MONTHLY_HISTORY.VALIDATION_FAILED' ||
    code === 'INVALID_RESPONSE_SCHEMA'
  ) {
    return fallback;
  }
  return fallback;
}
