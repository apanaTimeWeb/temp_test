// RESPONSIBILITY: Define canonical route and API contracts for superadmin_billing/billing_transactions.
export const SUPERADMIN_BILLING_TRANSACTIONS_ROUTES = {
  root: '/superadmin/superadmin_billing/billing_transactions',
  invoices: '/superadmin/superadmin_billing/billing_invoices',
  revenueReports: '/superadmin/superadmin_billing/billing_revenue_reports',
  dashboardOverview: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_BILLING_TRANSACTIONS_API = {
  list: '/api/v1/superadmin/billing/transactions-ledger',
} as const;
