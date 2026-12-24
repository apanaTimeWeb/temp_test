// RESPONSIBILITY: Route prefix, permission codes, canonical event names, limits, and safe messages for billing-outstanding-revenue-reports (Rule 5, Rule 49).
// FLOW: Controllers / Services / Repositories / Exceptions -> superadmin-billing-outstanding-revenue-reports-constants.ts

export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MODULE =
  'superadmin-billing-outstanding-revenue-reports' as const;
export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX =
  'superadmin/billing/outstanding-revenue-reports' as const;
export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION =
  'superadmin.billing.outstanding_reports.view' as const;
export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_UPDATE_PERMISSION =
  'superadmin.billing.outstanding_reports.update' as const;
export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_FALLBACK_UPDATE_PERMISSION =
  'superadmin.billing.invoices.update' as const;

export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_EVENTS = {
  LATE_FEE_APPLIED: 'BILLING.LATE_FEE.APPLIED',
} as const;

export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ERRORS = {
  FORBIDDEN: 'BILLING.OUTSTANDING_REPORTS.FORBIDDEN',
  VALIDATION: 'BILLING.OUTSTANDING_REPORTS.VALIDATION_FAILED',
  NOT_FOUND: 'BILLING.OUTSTANDING_REPORTS.NOT_FOUND',
  CONFLICT: 'BILLING.OUTSTANDING_REPORTS.CONFLICT',
  INTERNAL: 'BILLING.OUTSTANDING_REPORTS.INTERNAL_ERROR',
} as const;

export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MESSAGE_KEYS = {
  FORBIDDEN: 'outstandingRevenue.errors.forbidden',
  VALIDATION: 'outstandingRevenue.errors.validationFailed',
  NOT_FOUND: 'outstandingRevenue.errors.notFound',
  CONFLICT: 'outstandingRevenue.errors.conflict',
  INTERNAL: 'outstandingRevenue.errors.internalError',
} as const;

export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_LIMITS = {
  MAX_OUTSTANDING_ROWS: 200,
  DEFAULT_LATE_FEE_INR: 500,
  MIN_LATE_FEE_INR: 1,
  MAX_LATE_FEE_INR: 100000,
} as const;
