// RESPONSIBILITY: Constants, events, and error codes for manager absentee report.
// FLOW: ManagerAttendanceAbsenteeReportCommandController | ManagerAttendanceAbsenteeReportQueryController | ManagerAttendanceAbsenteeReportValidationException -> manager-attendance-absentee-report.constants.ts

export const MANAGER_ABSENTEE_REPORT_RATE_TIERS = {
  READ: 'MANAGER_ATTENDANCE_READ',
  WRITE: 'MANAGER_ATTENDANCE_WRITE',
} as const;

export const MANAGER_ABSENTEE_REPORT_EVENTS = {
  PARENT_NOTIFIED: 'manager.attendance.absentee.parent_notified',
} as const;

export const MANAGER_ABSENTEE_REPORT_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_ABSENTEE_VALIDATION_FAILED',
    messageKey: 'MANAGER.ABSENTEE.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_ABSENTEE_NOT_FOUND',
    messageKey: 'MANAGER.ABSENTEE.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_ABSENTEE_DB_UNAVAILABLE',
    messageKey: 'MANAGER.ABSENTEE.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_ABSENTEE_TX_FAILED',
    messageKey: 'MANAGER.ABSENTEE.TRANSACTION_FAILED',
  },
} as const;
