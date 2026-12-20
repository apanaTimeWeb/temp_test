// RESPONSIBILITY: Constants, PG-aligned attendance status enums, registered events, and Rule 64 error codes for manager absentee report.
// FLOW: controllers | dto | exceptions | repositories | services -> manager-attendance-absentee-report.constants.ts

export const MANAGER_ABSENTEE_REPORT_RATE_TIERS = {
  READ: 'MANAGER_ATTENDANCE_READ',
  WRITE: 'MANAGER_ATTENDANCE_WRITE',
  EXPORT: 'MANAGER_ATTENDANCE_EXPORT',
} as const;

export const MANAGER_ABSENTEE_REPORT_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_ABSENTEE_REPORT_DEFAULT_SHIFT = 'Full Day';
export const MANAGER_ABSENTEE_REPORT_DEFAULT_LEAVE_REASON = 'Authorized Leave';
export const MANAGER_ABSENTEE_REPORT_DEFAULT_LEAVE_DURATION = '10 Days';
export const MANAGER_ABSENTEE_REPORT_OUTBOX_SCHEMA_VERSION = 1;

export const MANAGER_ABSENTEE_REPORT_MAX_EXPORT_ROWS = 1000;
export const MANAGER_ABSENTEE_REPORT_EXPORT_PAGE_SIZE = 100;
export const MANAGER_ABSENTEE_REPORT_MAX_BATCH_ALERTS = 100;

export enum ManagerAttendanceRecordStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
  EXCUSED = 'EXCUSED',
}

export const MANAGER_ABSENTEE_REPORT_EVENTS = {
  PARENT_NOTIFIED: 'COMMUNICATION.NOTIFICATION.DISPATCHED',
} as const;

export const MANAGER_ABSENTEE_REPORT_MESSAGES = {
  LISTED: 'Absentee report loaded successfully.',
  EXPORTED: 'Absentee report CSV exported successfully.',
  ALERTS_SENT: 'Absentee parent alerts processed successfully.',
  PARENT_NOTIFIED: 'Parent notification recorded successfully.',
  EXCUSED_UPDATED: 'Excused leave status updated successfully.',
} as const;

export const MANAGER_ABSENTEE_REPORT_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'ATTENDANCE.ABSENTEE.VALIDATION_FAILED',
    message: 'Invalid absentee report request parameters.',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ATTENDANCE.ABSENTEE.FORBIDDEN',
    message: 'You do not have permission to access this branch absentee report.',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ATTENDANCE.ABSENTEE.NOT_FOUND',
    message: 'Member was not found in tenant/branch scope.',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ATTENDANCE.ABSENTEE.CONFLICT',
    message: 'A conflicting attendance record occurred.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ATTENDANCE.ABSENTEE.DATABASE_UNAVAILABLE',
    message: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ATTENDANCE.ABSENTEE.TRANSACTION_FAILED',
    message: 'Unable to process absentee report request right now.',
  },
} as const;
