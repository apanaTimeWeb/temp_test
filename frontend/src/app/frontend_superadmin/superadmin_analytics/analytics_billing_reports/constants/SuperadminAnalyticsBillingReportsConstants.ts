// constants/SuperadminAnalyticsBillingReportsConstants.ts
// Constant configurations for Superadmin Billing Reports

import type { SuperadminAnalyticsBillingReportsFilters } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';

export const BILLING_PAYMENT_STATUSES = ['PAID', 'PENDING', 'FAILED', 'REFUNDED', 'OVERDUE'] as const;

export const BILLING_REPORTS_DATE_RANGES = [
  { value: 'today', labelKey: 'DATE_RANGE_TODAY' },
  { value: 'last_7_days', labelKey: 'DATE_RANGE_LAST_7_DAYS' },
  { value: 'last_30_days', labelKey: 'DATE_RANGE_LAST_30_DAYS' },
  { value: 'last_90_days', labelKey: 'DATE_RANGE_LAST_90_DAYS' },
  { value: 'this_year', labelKey: 'DATE_RANGE_THIS_YEAR' },
  { value: 'all_time', labelKey: 'DATE_RANGE_ALL_TIME' },
] as const;

export const DEFAULT_BILLING_REPORTS_FILTERS: SuperadminAnalyticsBillingReportsFilters = {
  dateRange: 'last_30_days',
  libraryId: 'ALL',
  branchId: 'ALL',
  plan: 'ALL',
  status: 'ALL',
  adminId: 'ALL',
  paymentStatus: 'ALL',
  searchQuery: '',
  page: 1,
  limit: 10,
  sortBy: 'invoiceDate',
  sortOrder: 'desc',
};

export const BILLING_PAYMENT_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PAID: { bg: 'bg-success-bg border-border', text: 'text-success-text' },
  PENDING: { bg: 'bg-warning-bg border-border', text: 'text-warning-text' },
  FAILED: { bg: 'bg-danger-bg border-border', text: 'text-danger-text' },
  REFUNDED: { bg: 'bg-info-bg border-border', text: 'text-info-text' },
  OVERDUE: { bg: 'bg-purple-bg border-border', text: 'text-purple-text' },
};
