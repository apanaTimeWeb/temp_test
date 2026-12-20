// RESPONSIBILITY: Constants, enums, rate tiers, canonical events, and error codes for manager seat gap report (Rules 5, 50, 64, 95).
// FLOW: accounting-seat-gap-report controllers | services | repositories | exceptions | dto -> manager-accounting-seat-gap-report.constants.ts

export enum ManagerSeatGapStatus {
  VACANT = 'vacant',
  MAINTENANCE = 'maintenance',
}

export const MANAGER_SEAT_GAP_DEFAULT_CURRENCY = 'INR';
export const MANAGER_SEAT_GAP_MAX_EXPORT_ROWS = 1000;
export const MANAGER_SEAT_GAP_EXPORT_PAGE_SIZE = 100;
export const MANAGER_SEAT_GAP_OUTBOX_SCHEMA_VERSION = 1;

export const MANAGER_SEAT_GAP_RATE_TIER = 'MANAGER_ACCOUNTING_READ' as const;
export const MANAGER_SEAT_GAP_WRITE_TIER = 'MANAGER_ACCOUNTING_WRITE' as const;
export const MANAGER_SEAT_GAP_EXPORT_TIER = 'MANAGER_ACCOUNTING_EXPORT' as const;

/** Registered canonical Rule 50 events matching src/core/event-registry.constants.ts. */
export const MANAGER_SEAT_GAP_EVENTS = {
  SHIFT_UPDATED: 'ADMIN.SEATS_MATRIX.SHIFT_UPDATED',
  SEAT_STATUS_UPDATED: 'ADMIN.SEATS_MATRIX.STATUS_UPDATED',
} as const;

export const MANAGER_SEAT_GAP_MESSAGES = {
  REPORT_LOADED: 'messages.manager_accounting_seat_gap_report.reportLoaded',
  LEADS_LOADED: 'messages.manager_accounting_seat_gap_report.leadsLoaded',
  EXPORTED: 'messages.manager_accounting_seat_gap_report.exported',
  STATUS_UPDATED: 'messages.manager_accounting_seat_gap_report.statusUpdated',
} as const;

export const MANAGER_SEAT_GAP_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'ACCOUNTING.SEAT_GAP.VALIDATION_FAILED',
    messageKey: 'errors.manager_accounting_seat_gap_report.validationFailed',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ACCOUNTING.SEAT_GAP.FORBIDDEN',
    messageKey: 'errors.manager_accounting_seat_gap_report.forbidden',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ACCOUNTING.SEAT_GAP.NOT_FOUND',
    messageKey: 'errors.manager_accounting_seat_gap_report.notFound',
  },
  SEAT_OCCUPIED: {
    error: 'CONFLICT',
    errorCode: 'ACCOUNTING.SEAT_GAP.SEAT_OCCUPIED',
    messageKey: 'errors.manager_accounting_seat_gap_report.seatOccupied',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ACCOUNTING.SEAT_GAP.CONFLICT',
    messageKey: 'errors.manager_accounting_seat_gap_report.conflict',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ACCOUNTING.SEAT_GAP.DB_UNAVAILABLE',
    messageKey: 'errors.manager_accounting_seat_gap_report.databaseUnavailable',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ACCOUNTING.SEAT_GAP.TX_FAILED',
    messageKey: 'errors.manager_accounting_seat_gap_report.transactionFailed',
  },
} as const;
