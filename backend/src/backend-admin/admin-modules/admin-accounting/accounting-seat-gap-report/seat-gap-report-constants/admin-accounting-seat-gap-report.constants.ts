// RESPONSIBILITY: Constants, Rule 50 event name, defaults, and structured error codes for seat gap reports (Rule 5, Rule 64).
// FLOW: controller | service | exceptions -> admin-accounting-seat-gap-report.constants.ts

export const ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER = 'ADMIN_FINANCE_REPORT_READ' as const;
export const ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_ACCOUNTING_SEAT_GAP_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;

export enum AdminSeatGapDbStatus {
  FREE = 'FREE',
  MAINTENANCE = 'MAINTENANCE',
  BROKEN = 'BROKEN',
}

export enum AdminSeatGapReportStatus {
  VACANT = 'vacant',
  MAINTENANCE = 'maintenance',
}

export const ADMIN_ACCOUNTING_SEAT_GAP_EVENTS = {
  GENERATED: 'ACCOUNTING.SEAT_GAP_REPORT.GENERATED',
} as const;

export const ADMIN_ACCOUNTING_SEAT_GAP_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_accounting_seat_gap_report.validationFailed',
    defaultMessage: 'Seat gap report query validation failed.',
  },
  INVALID_DATE_RANGE: {
    error: 'VALIDATION_ERROR',
    errorCode: 'ADMIN.SEAT_GAP.INVALID_DATE_RANGE',
    messageKey: 'errors.admin_accounting_seat_gap_report.invalidDateRange',
    defaultMessage: 'startDate must be on or before endDate.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN.SEAT_GAP.DB_UNAVAILABLE',
    messageKey: 'errors.admin_accounting_seat_gap_report.databaseUnavailable',
    defaultMessage: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'ADMIN.SEAT_GAP.TX_FAILED',
    messageKey: 'errors.admin_accounting_seat_gap_report.transactionFailed',
    defaultMessage: 'Unable to generate seat gap report. Please try again.',
  },
} as const;

export const ADMIN_ACCOUNTING_SEAT_GAP_MESSAGES = {
  GENERATED: 'messages.admin_accounting_seat_gap_report.generated',
} as const;
