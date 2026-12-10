// RESPONSIBILITY: Constants, events, and error codes for manager daily attendance.
// FLOW: ManagerAttendanceDailyCommandController | ManagerAttendanceDailyQueryController | ManagerAttendanceDailyQueryDto | ManagerAttendanceDailyValidationException -> manager-attendance-daily.constants.ts

export const MANAGER_ATTENDANCE_DAILY_RATE_TIERS = {
  READ: 'MANAGER_ATTENDANCE_READ',
  WRITE: 'MANAGER_ATTENDANCE_WRITE',
} as const;

export const MANAGER_ATTENDANCE_STATUSES = [
  'PRESENT',
  'ABSENT',
  'LATE',
  'ON_LEAVE',
  'CHECKED_IN',
  'CHECKED_OUT',
  'OVERSTAY',
] as const;

export const MANAGER_ATTENDANCE_DAILY_EVENTS = {
  MARKED: 'manager.attendance.daily.marked',
  BULK_MARKED: 'manager.attendance.daily.bulk_marked',
} as const;

export const MANAGER_ATTENDANCE_DAILY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_ATT_DAILY_VALIDATION_FAILED',
    messageKey: 'MANAGER.ATT_DAILY.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_ATT_DAILY_NOT_FOUND',
    messageKey: 'MANAGER.ATT_DAILY.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_ATT_DAILY_DB_UNAVAILABLE',
    messageKey: 'MANAGER.ATT_DAILY.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_ATT_DAILY_TX_FAILED',
    messageKey: 'MANAGER.ATT_DAILY.TRANSACTION_FAILED',
  },
} as const;
