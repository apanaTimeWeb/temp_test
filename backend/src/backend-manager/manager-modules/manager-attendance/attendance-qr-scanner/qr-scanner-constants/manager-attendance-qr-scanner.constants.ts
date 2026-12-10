// RESPONSIBILITY: Constants, events, and error codes for manager QR attendance scanner.
// FLOW: ManagerAttendanceQrScannerCommandController | ManagerAttendanceQrScannerQueryController | ManagerAttendanceQrScannerValidationException -> manager-attendance-qr-scanner.constants.ts

export const MANAGER_QR_SCANNER_RATE_TIERS = {
  READ: 'MANAGER_ATTENDANCE_READ',
  WRITE: 'MANAGER_ATTENDANCE_WRITE',
} as const;

export const MANAGER_QR_SCANNER_EVENTS = {
  CHECKED_IN: 'manager.attendance.qr.checked_in',
  CHECKED_OUT: 'manager.attendance.qr.checked_out',
} as const;

export const MANAGER_QR_SCANNER_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_QR_SCAN_VALIDATION_FAILED',
    messageKey: 'MANAGER.QR_SCAN.VALIDATION_FAILED',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER_QR_SCAN_CONFLICT',
    messageKey: 'MANAGER.QR_SCAN.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_QR_SCAN_NOT_FOUND',
    messageKey: 'MANAGER.QR_SCAN.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_QR_SCAN_DB_UNAVAILABLE',
    messageKey: 'MANAGER.QR_SCAN.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_QR_SCAN_TX_FAILED',
    messageKey: 'MANAGER.QR_SCAN.TRANSACTION_FAILED',
  },
} as const;
