// RESPONSIBILITY: Define canonical route/configuration constants for billing invoices.
const SUPERADMIN_BILLING_INVOICES_URLS = {
  PAGE: '/superadmin/superadmin_billing/billing_invoices',
  SCREEN: '/superadmin/superadmin_billing/billing_invoices',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
  TRANSACTIONS: '/superadmin/superadmin_billing/billing_transactions',
  REVENUE_REPORTS: '/superadmin/superadmin_billing/billing_revenue_reports',
} as const;

export const SUPERADMIN_BILLING_INVOICES_ROUTES = {
  SUPERADMIN_BILLING_INVOICES_URLS: SUPERADMIN_BILLING_INVOICES_URLS,
} as const;

/** Verified backend API endpoints for `SuperadminBillingInvoicesQueryController` & `CommandController`. */
export const SUPERADMIN_BILLING_INVOICES_API = {
  list: '/api/v1/superadmin/billing/invoices',
  detail: (invoiceId: string) => `/api/v1/superadmin/billing/invoices/${encodeURIComponent(invoiceId)}`,
  failurePolicy: '/api/v1/superadmin/billing/invoices/failure-policy',
  create: '/api/v1/superadmin/billing/invoices',
  update: (invoiceId: string) => `/api/v1/superadmin/billing/invoices/${encodeURIComponent(invoiceId)}`,
  creditNotes: '/api/v1/superadmin/billing/invoices/credit-notes',
  autoGenerate: '/api/v1/superadmin/billing/invoices/auto-generate',
  libraries: '/api/v1/superadmin/billing/invoices/libraries',
} as const;
