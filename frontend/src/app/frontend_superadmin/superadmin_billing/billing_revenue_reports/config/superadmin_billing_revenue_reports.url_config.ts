// RESPONSIBILITY: Define canonical route and API contracts for superadmin_billing/billing_revenue_reports.
export const SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES = {
  root: '/superadmin/superadmin_billing/billing_revenue_reports',
  invoices: '/superadmin/superadmin_billing/billing_invoices',
  transactions: '/superadmin/superadmin_billing/billing_transactions',
  dashboardOverview: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_BILLING_REVENUE_REPORTS_API = {
  list: '/api/v1/superadmin/billing/outstanding-revenue-reports',
  applyLateFee: '/api/v1/superadmin/billing/outstanding-revenue-reports/late-fee',
} as const;
