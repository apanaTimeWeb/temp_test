// RESPONSIBILITY: Route prefix, permission codes, limits and event names for billing-outstanding-revenue-reports.
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryController | SuperadminBillingOutstandingRevenueReportsQueryService -> superadmin-billing-outstanding-revenue-reports-constants.ts

export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_MODULE =
  'superadmin-billing-outstanding-revenue-reports' as const;
export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX =
  'superadmin/billing/outstanding-revenue-reports' as const;
export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION =
  'superadmin.billing.outstanding_reports.view' as const;
export const SUPERADMIN_BILLING_OUTSTANDING_REPORTS_UPDATE_PERMISSION =
  'superadmin.billing.outstanding_reports.update' as const;
