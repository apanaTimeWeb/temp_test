// RESPONSIBILITY: Constants, PG-aligned attendance/method enums, legacy aliases, and Rule 64 error codes for manager daily attendance.
// FLOW: controllers | dto | exceptions | repositories | services -> manager-attendance-daily.constants.ts

export const MANAGER_ATTENDANCE_DAILY_RATE_TIERS = {
  READ: 'MANAGER_ATTENDANCE_READ',
  WRITE: 'MANAGER_ATTENDANCE_WRITE',
  EXPORT: 'MANAGER_ATTENDANCE_EXPORT',
} as const;

export const MANAGER_ATTENDANCE_DAILY_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_ATTENDANCE_DAILY_DEFAULT_SHIFT = 'Full Day';
export const MANAGER_ATTENDANCE_DAILY_DEFAULT_SEAT = 'Unassigned';
export const MANAGER_ATTENDANCE_DAILY_LEAVE_REASON_MAX = 255;
export const MANAGER_ATTENDANCE_DAILY_MAX_EXPORT_ROWS = 1000;
export const MANAGER_ATTENDANCE_DAILY_EXPORT_PAGE_SIZE = 100;

export enum ManagerAttendanceDbStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
  EXCUSED = 'EXCUSED',
}

export enum ManagerAttendanceDbCheckInMethod {
  MANUAL = 'MANUAL',
  QR_SCANNER = 'QR_SCANNER',
  BIOMETRIC = 'BIOMETRIC',
}

export const MANAGER_ATTENDANCE_STATUSES = [
  'PRESENT',
  'ABSENT',
  'LATE',
  'EXCUSED',
  'ON_LEAVE',
  'CHECKED_IN',
  'CHECKED_OUT',
  'OVERSTAY',
] as const;

export type ManagerAttendanceStatusInput = (typeof MANAGER_ATTENDANCE_STATUSES)[number];

export const MANAGER_ATTENDANCE_QUERY_STATUSES = [...MANAGER_ATTENDANCE_STATUSES, 'NOT_MARKED'] as const;
export type ManagerAttendanceQueryStatusInput = (typeof MANAGER_ATTENDANCE_QUERY_STATUSES)[number];

export const MANAGER_ATTENDANCE_CHECK_IN_METHODS = ['MANUAL', 'QR', 'QR_SCAN', 'QR_SCANNER', 'BIOMETRIC'] as const;
export type ManagerAttendanceCheckInMethodInput = (typeof MANAGER_ATTENDANCE_CHECK_IN_METHODS)[number];

export const MANAGER_ATTENDANCE_STATUS_TO_DB: Readonly<Record<ManagerAttendanceStatusInput, ManagerAttendanceDbStatus>> = {
  PRESENT: ManagerAttendanceDbStatus.PRESENT,
  ABSENT: ManagerAttendanceDbStatus.ABSENT,
  LATE: ManagerAttendanceDbStatus.LATE,
  EXCUSED: ManagerAttendanceDbStatus.EXCUSED,
  ON_LEAVE: ManagerAttendanceDbStatus.EXCUSED,
  CHECKED_IN: ManagerAttendanceDbStatus.PRESENT,
  CHECKED_OUT: ManagerAttendanceDbStatus.PRESENT,
  OVERSTAY: ManagerAttendanceDbStatus.PRESENT,
};

export const MANAGER_ATTENDANCE_METHOD_TO_DB: Readonly<Record<ManagerAttendanceCheckInMethodInput, ManagerAttendanceDbCheckInMethod>> = {
  MANUAL: ManagerAttendanceDbCheckInMethod.MANUAL,
  QR: ManagerAttendanceDbCheckInMethod.QR_SCANNER,
  QR_SCAN: ManagerAttendanceDbCheckInMethod.QR_SCANNER,
  QR_SCANNER: ManagerAttendanceDbCheckInMethod.QR_SCANNER,
  BIOMETRIC: ManagerAttendanceDbCheckInMethod.BIOMETRIC,
};

export const MANAGER_ATTENDANCE_DAILY_MESSAGES = {
  LISTED: 'Daily attendance loaded successfully.',
  EXPORTED: 'Daily attendance CSV exported successfully.',
  MARKED: 'Daily attendance marked successfully.',
  BULK_MARKED: 'Daily attendance records bulk-marked successfully.',
} as const;

export const MANAGER_ATTENDANCE_DAILY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'ATTENDANCE.DAILY.VALIDATION_FAILED',
    message: 'Invalid daily attendance request parameters.',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ATTENDANCE.DAILY.FORBIDDEN',
    message: 'You do not have permission to access this branch daily attendance.',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ATTENDANCE.DAILY.NOT_FOUND',
    message: 'Member or attendance record was not found in tenant/branch scope.',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ATTENDANCE.DAILY.CONFLICT',
    message: 'A conflicting daily attendance record occurred.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ATTENDANCE.DAILY.DATABASE_UNAVAILABLE',
    message: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ATTENDANCE.DAILY.TRANSACTION_FAILED',
    message: 'Unable to process daily attendance request right now.',
  },
} as const;
