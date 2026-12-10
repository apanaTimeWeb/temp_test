// RESPONSIBILITY: Constants, enums, events, and error codes for staff payroll.
// FLOW: AdminStaffPayrollAttendanceStatsDto | AdminStaffPayrollCommandController | AdminStaffPayrollQueryController | AdminStaffPayrollValidationException -> admin-staff-payroll.constants.ts

export const ADMIN_STAFF_PAYROLL_RATE_TIER = 'ADMIN_STAFF_PAYROLL' as const;

export const ADMIN_PAYROLL_STATUS_VALUES = ['PENDING', 'DISBURSED', 'ON_HOLD'] as const;
export const ADMIN_PAYROLL_PAYMENT_METHODS = ['BANK_TRANSFER', 'UPI', 'CASH'] as const;

export const ADMIN_STAFF_PAYROLL_EVENTS = {
  CREATED: 'admin.staff.payroll.created',
  DISBURSED: 'admin.staff.payroll.disbursed',
} as const;

export const ADMIN_STAFF_PAYROLL_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_STAFF_PAYROLL_VALIDATION_FAILED', messageKey: 'ADMIN.STAFF_PAYROLL.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_STAFF_PAYROLL_NOT_FOUND', messageKey: 'ADMIN.STAFF_PAYROLL.NOT_FOUND' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN_STAFF_PAYROLL_CONFLICT', messageKey: 'ADMIN.STAFF_PAYROLL.CONFLICT' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_STAFF_PAYROLL_DB_UNAVAILABLE', messageKey: 'ADMIN.STAFF_PAYROLL.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_STAFF_PAYROLL_TX_FAILED', messageKey: 'ADMIN.STAFF_PAYROLL.TRANSACTION_FAILED' },
} as const;
