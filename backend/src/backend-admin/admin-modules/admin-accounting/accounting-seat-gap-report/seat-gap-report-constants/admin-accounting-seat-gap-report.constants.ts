// RESPONSIBILITY: Constants, events, and error codes for seat-gap & revenue-loss report.
// FLOW: AdminAccountingSeatGapReportQueryController | AdminAccountingSeatGapValidationException -> admin-accounting-seat-gap-report.constants.ts

export const ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER = 'ADMIN_FINANCE_REPORT_READ' as const;

export const ADMIN_ACCOUNTING_SEAT_GAP_EVENTS = {
  GENERATED: 'admin.accounting.seat_gap_report.generated',
} as const;

export const ADMIN_ACCOUNTING_SEAT_GAP_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_SEAT_GAP_VALIDATION_FAILED', messageKey: 'ADMIN.SEAT_GAP.VALIDATION_FAILED' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_SEAT_GAP_DB_UNAVAILABLE', messageKey: 'ADMIN.SEAT_GAP.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_SEAT_GAP_TX_FAILED', messageKey: 'ADMIN.SEAT_GAP.TRANSACTION_FAILED' },
} as const;
