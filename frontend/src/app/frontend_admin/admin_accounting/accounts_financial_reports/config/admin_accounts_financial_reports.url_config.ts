// RESPONSIBILITY: Define canonical route and API endpoint constants for accounts_financial_reports.
export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_ROUTES = {
  ROOT: '/admin/admin_accounting/accounts_financial_reports',
} as const;

export const ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API = {
  FINANCIAL: '/api/v1/admin/accounting/reports/financial',
} as const;
