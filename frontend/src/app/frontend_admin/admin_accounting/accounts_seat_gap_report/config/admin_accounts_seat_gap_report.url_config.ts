

/**
 * Canonical UI/API contract for admin_accounts_seat_gap_report.
 */
export const ADMIN_ACCOUNTS_SEAT_GAP_REPORT_ROUTES = {
  ROOT: '/admin/admin_accounting/accounts_seat_gap_report',
} as const;

export const ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API = {
  SEAT_GAP: '/api/v1/admin/accounting/reports/seat-gap',
} as const;
