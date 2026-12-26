/** Canonical UI route contract for admin_dashboard/dashboard_overview. */
export const ADMIN_DASHBOARD_OVERVIEW_ROUTES = {
  ROOT: '/admin/admin_dashboard/dashboard_overview',
  MEMBERS_DIRECTORY: '/admin/admin_members/members_directory',
  SEATS_MATRIX: '/admin/admin_seats/seats_matrix',
  FINANCE_PAYMENTS: '/admin/admin_finance/finance_payments',
  ACCOUNTS_DAILY_SETTLEMENT: '/admin/admin_accounting/accounts_daily_settlement',
  LOCKERS_MATRIX: '/admin/admin_lockers/lockers_matrix',
  FINANCE_AUTO_SUSPEND: '/admin/admin_finance/finance_auto_suspend',
  COMMUNICATION_COMPLAINTS: '/admin/admin_communication/communication_complaints',
} as const;

/** Verified 1:1 API contract wired to backend /api/v1/admin/dashboard/overview. */
export const ADMIN_DASHBOARD_OVERVIEW_API = {
  GET: '/api/v1/admin/dashboard/overview',
  BRANCH_SUMMARY: '/api/v1/admin/dashboard/overview/branch-summary',
} as const;
