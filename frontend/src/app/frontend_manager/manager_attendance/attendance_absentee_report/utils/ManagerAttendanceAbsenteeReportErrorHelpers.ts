// RESPONSIBILITY: Safe localized error-code mapping so raw error.message/stack never reach the UI.

import { MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';

export type AbsenteeReportErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'INVALID_RESPONSE'
  | 'TIMEOUT'
  | 'NETWORK'
  | 'SERVER'
  | 'LOAD_FAILED';

export function resolveAbsenteeErrorKey(error: unknown): AbsenteeReportErrorKey {
  if (!error || typeof error !== 'object') return 'LOAD_FAILED';
  const e = error as { statusCode?: number; errorCode?: string };
  const code = (e.errorCode ?? '').toUpperCase();
  const status = e.statusCode;

  if (status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.UNAUTHORIZED || code === 'UNAUTHORIZED') return 'UNAUTHORIZED';
  if (
    status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.FORBIDDEN ||
    code === 'FORBIDDEN' ||
    code === 'ATTENDANCE.ABSENTEE.FORBIDDEN'
  ) {
    return 'FORBIDDEN';
  }
  if (
    status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.NOT_FOUND ||
    code === 'NOT_FOUND' ||
    code === 'ATTENDANCE.ABSENTEE.NOT_FOUND'
  ) {
    return 'NOT_FOUND';
  }
  if (
    status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.CONFLICT ||
    code === 'CONFLICT' ||
    code === 'ATTENDANCE.ABSENTEE.CONFLICT' ||
    code === 'IDEMPOTENCY.KEY_CONFLICT' ||
    code === 'IDEMPOTENCY.REQUEST_IN_PROGRESS'
  ) {
    return 'CONFLICT';
  }
  if (
    status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.BAD_REQUEST ||
    status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.UNPROCESSABLE_ENTITY ||
    code === 'VALIDATION_ERROR' ||
    code === 'ATTENDANCE.ABSENTEE.VALIDATION_FAILED' ||
    code === 'IDEMPOTENCY.KEY_REQUIRED'
  ) {
    return 'VALIDATION';
  }
  if (status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.TOO_MANY_REQUESTS || code === 'RATE_LIMITED') {
    return 'RATE_LIMITED';
  }
  if (code === 'INVALID_RESPONSE_SCHEMA') return 'INVALID_RESPONSE';
  if (status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.GATEWAY_TIMEOUT || code === 'TIMEOUT') return 'TIMEOUT';
  if (
    status === MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.SERVICE_UNAVAILABLE ||
    code === 'NETWORK_ERROR' ||
    code === 'ATTENDANCE.ABSENTEE.DATABASE_UNAVAILABLE'
  ) {
    return 'NETWORK';
  }
  if (
    code === 'ATTENDANCE.ABSENTEE.TRANSACTION_FAILED' ||
    (typeof status === 'number' && status >= MANAGER_ATTENDANCE_ABSENTEE_HTTP_STATUS.INTERNAL_SERVER_ERROR)
  ) {
    return 'SERVER';
  }
  return 'LOAD_FAILED';
}

export function resolveAbsenteeErrorMessage(
  error: unknown,
  tErrors: (key: AbsenteeReportErrorKey) => string,
): string {
  return tErrors(resolveAbsenteeErrorKey(error));
}
