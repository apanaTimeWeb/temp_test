// RESPONSIBILITY: Constants and Rule 64 error codes for manager monthly attendance history.
// FLOW: controller | dto | exceptions | repositories | services -> manager-attendance-monthly-history.constants.ts

export const MANAGER_MONTHLY_HISTORY_RATE_TIER = 'MANAGER_ATTENDANCE_READ' as const;
export const MANAGER_MONTHLY_HISTORY_EXPORT_RATE_TIER = 'MANAGER_ATTENDANCE_EXPORT' as const;
export const MANAGER_MONTHLY_HISTORY_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_MONTHLY_HISTORY_DEFAULT_SHIFT = 'Full Day';
export const MANAGER_MONTHLY_HISTORY_DEFAULT_SEAT = 'Unassigned';
export const MANAGER_MONTHLY_HISTORY_MAX_EXPORT_ROWS = 1000;
export const MANAGER_MONTHLY_HISTORY_EXPORT_PAGE_SIZE = 100;

export const MANAGER_MONTHLY_HISTORY_MESSAGES = {
  LOADED: 'Monthly attendance history loaded successfully.',
  EXPORTED: 'Monthly attendance history CSV exported successfully.',
} as const;

export const MANAGER_MONTHLY_HISTORY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'ATTENDANCE.MONTHLY_HISTORY.VALIDATION_FAILED',
    message: 'Invalid monthly attendance history request parameters.',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ATTENDANCE.MONTHLY_HISTORY.FORBIDDEN',
    message: 'You do not have permission to access this branch monthly attendance history.',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ATTENDANCE.MONTHLY_HISTORY.NOT_FOUND',
    message: 'Member attendance history was not found in tenant/branch scope.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ATTENDANCE.MONTHLY_HISTORY.DATABASE_UNAVAILABLE',
    message: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ATTENDANCE.MONTHLY_HISTORY.TRANSACTION_FAILED',
    message: 'Unable to process monthly attendance history request right now.',
  },
} as const;
