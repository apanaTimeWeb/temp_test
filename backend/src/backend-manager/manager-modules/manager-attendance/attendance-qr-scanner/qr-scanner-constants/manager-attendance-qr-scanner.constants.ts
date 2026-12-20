// RESPONSIBILITY: Constants, defaults, and Rule 64 error codes for manager QR attendance scanner.
// FLOW: controllers | dto | exceptions | repositories | services -> manager-attendance-qr-scanner.constants.ts

export const MANAGER_QR_SCANNER_RATE_TIERS = {
  READ: 'MANAGER_ATTENDANCE_READ',
  WRITE: 'MANAGER_ATTENDANCE_WRITE',
} as const;

export const MANAGER_QR_SCANNER_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_QR_SCANNER_DEFAULT_SHIFT = 'Full Day';
export const MANAGER_QR_SCANNER_DEFAULT_SEAT = 'Unassigned';
export const MANAGER_QR_SCANNER_EARLY_GRACE_MINUTES = 30;

export const MANAGER_QR_SCANNER_MESSAGES = {
  LISTED: 'Recent QR scans loaded successfully.',
  CHECKED_IN: 'Member checked in via QR scanner.',
  CHECKED_OUT: 'Member checked out via QR scanner.',
} as const;

export const MANAGER_QR_SCANNER_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'ATTENDANCE.QR_SCAN.VALIDATION_FAILED',
    message: 'Invalid QR attendance scan request parameters.',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ATTENDANCE.QR_SCAN.FORBIDDEN',
    message: 'You do not have permission to access this branch QR scanner.',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ATTENDANCE.QR_SCAN.CONFLICT',
    message: 'QR attendance scan conflict.',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ATTENDANCE.QR_SCAN.NOT_FOUND',
    message: 'Member was not found in tenant/branch scope.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ATTENDANCE.QR_SCAN.DATABASE_UNAVAILABLE',
    message: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ATTENDANCE.QR_SCAN.TRANSACTION_FAILED',
    message: 'Unable to process QR attendance scan right now.',
  },
} as const;
