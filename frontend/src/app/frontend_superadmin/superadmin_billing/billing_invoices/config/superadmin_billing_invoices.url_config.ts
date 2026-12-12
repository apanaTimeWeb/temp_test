// RESPONSIBILITY: Define canonical route/configuration constants for billing invoices.
const SUPERADMIN_BILLING_INVOICES_URLS = {
  PAGE: '/superadmin/superadmin_billing/billing_invoices',
  SCREEN: '/superadmin/superadmin_billing/billing_invoices',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
  MEMBER_INVOICES: '/superadmin/superadmin_billing/billing_member_invoices',
  MEMBER_RECEIPTS: '/superadmin/superadmin_billing/billing_member_receipts',
} as const;

const CANONICAL_OWNER_ROUTE = '/superadmin/superadmin_billing/billing_invoices';

const SUPERADMIN_BILLING_INVOICES_WORKFLOW_URLS = {
  member_invoices: `${CANONICAL_OWNER_ROUTE}?view=member_invoices`,
  member_receipts: `${CANONICAL_OWNER_ROUTE}?view=member_receipts`,
} as const;

export const SUPERADMIN_BILLING_INVOICES_ROUTES = {
  SUPERADMIN_BILLING_INVOICES_URLS: SUPERADMIN_BILLING_INVOICES_URLS,
  SUPERADMIN_BILLING_INVOICES_WORKFLOW_URLS: SUPERADMIN_BILLING_INVOICES_WORKFLOW_URLS,
} as const;

/** Verified backend API endpoints for `SuperadminBillingInvoicesQueryController` & `CommandController`. */
export const SUPERADMIN_BILLING_INVOICES_API = {
  list: '/api/v1/superadmin/billing/invoices',
  detail: (invoiceId: string) => `/api/v1/superadmin/billing/invoices/${invoiceId}`,
  failurePolicy: '/api/v1/superadmin/billing/invoices/failure-policy',
  create: '/api/v1/superadmin/billing/invoices',
  update: (invoiceId: string) => `/api/v1/superadmin/billing/invoices/${invoiceId}`,
  creditNotes: '/api/v1/superadmin/billing/invoices/credit-notes',
  transactionsLedger: '/api/v1/superadmin/billing/transactions-ledger',
  outstandingReports: '/api/v1/superadmin/billing/outstanding-revenue-reports',
} as const;

export const SUPERADMIN_NAVIGATION_ROUTES = {
  billing_invoices: '/superadmin/superadmin_billing/billing_invoices',
} as const;
