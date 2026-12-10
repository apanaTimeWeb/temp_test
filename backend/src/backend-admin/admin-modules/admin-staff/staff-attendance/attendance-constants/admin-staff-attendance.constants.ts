// RESPONSIBILITY: Constants, enums, events, and error codes for staff attendance, roster & leaves.
// FLOW: AdminStaffAttendanceCommandController | AdminStaffAttendanceMarkDto | AdminStaffAttendanceQueryController | AdminStaffAttendanceValidationException | +1 more -> admin-staff-attendance.constants.ts

export const ADMIN_STAFF_ATTENDANCE_RATE_TIER = 'ADMIN_STAFF_STANDARD' as const;

export const ADMIN_STAFF_ATTENDANCE_STATUS_VALUES = ['PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE'] as const;
export const ADMIN_STAFF_LEAVE_TYPE_VALUES = ['CASUAL', 'SICK', 'VACATION', 'EMERGENCY', 'UNPAID'] as const;
export const ADMIN_STAFF_LEAVE_DECISION_VALUES = ['APPROVED', 'REJECTED'] as const;

export const ADMIN_STAFF_ATTENDANCE_EVENTS = {
  MARKED: 'admin.staff.attendance.marked',
  REGULARIZED: 'admin.staff.attendance.regularized',
  ROSTER_SAVED: 'admin.staff.roster.saved',
  LEAVE_REQUESTED: 'admin.staff.leave.requested',
  LEAVE_DECIDED: 'admin.staff.leave.decided',
} as const;

export const ADMIN_STAFF_ATTENDANCE_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_STAFF_ATT_VALIDATION_FAILED', messageKey: 'ADMIN.STAFF_ATT.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_STAFF_ATT_NOT_FOUND', messageKey: 'ADMIN.STAFF_ATT.NOT_FOUND' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN_STAFF_ATT_CONFLICT', messageKey: 'ADMIN.STAFF_ATT.CONFLICT' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_STAFF_ATT_DB_UNAVAILABLE', messageKey: 'ADMIN.STAFF_ATT.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_STAFF_ATT_TX_FAILED', messageKey: 'ADMIN.STAFF_ATT.TRANSACTION_FAILED' },
} as const;
