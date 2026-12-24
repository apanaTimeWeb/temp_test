// RESPONSIBILITY: Route prefix, permission codes, limits and event names for billing-invoices.
// FLOW: SuperadminBillingInvoicesCommandController | SuperadminBillingInvoicesCreditNoteIssueService | SuperadminBillingInvoicesFilterDto | SuperadminBillingInvoicesInvoiceCreateRequestDto | +8 more -> superadmin-billing-invoices-constants.ts

export const SUPERADMIN_BILLING_INVOICES_MODULE = 'superadmin-billing-invoices' as const;
export const SUPERADMIN_BILLING_INVOICES_RESOURCE = 'INVOICE' as const;
export const SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX = 'superadmin/billing/invoices' as const;

export const SUPERADMIN_BILLING_INVOICES_PERMISSIONS = {
  VIEW: 'superadmin.billing.invoices.view',
  DETAIL: 'superadmin.billing.invoices.detail',
  CREATE: 'superadmin.billing.invoices.create',
  UPDATE: 'superadmin.billing.invoices.update',
  CREDIT_NOTE_ISSUE: 'superadmin.billing.invoices.credit_note.issue',
  FAILURE_POLICY_UPDATE: 'superadmin.billing.invoices.failure_policy.update',
  AUTO_GENERATE: 'superadmin.billing.invoices.auto_generate',
} as const;

export const SUPERADMIN_BILLING_INVOICE_STATUSES = [
  'Paid',
  'Overdue',
  'Pending',
  'Partially Paid',
  'Failed',
  'Refunded',
] as const;

export const SUPERADMIN_BILLING_TAX_TYPES = ['intra', 'inter'] as const;
export const SUPERADMIN_BILLING_CYCLES = ['Monthly', 'Half-Yearly', 'Annual'] as const;

export const SUPERADMIN_BILLING_INVOICES_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  MAX_TENANT_LENGTH: 100,
  MAX_LEGAL_NAME_LENGTH: 120,
  MAX_ADDRESS_LENGTH: 200,
  GSTIN_LENGTH: 15,
  CGST_RATE: 9,
  SGST_RATE: 9,
  IGST_RATE: 18,
} as const;
