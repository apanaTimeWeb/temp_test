// constants/SuperadminAnalyticsPlatformReportsConstants.ts
// Constant configurations for Superadmin Platform Reports

import type { SuperadminAnalyticsPlatformReportsFilters } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';

export const PLATFORM_ACCOUNT_STATUSES = ['ACTIVE', 'SUSPENDED', 'INACTIVE', 'CHURNED'] as const;
export const PLATFORM_PAYMENT_STATUSES = ['PAID', 'PENDING', 'FAILED', 'OVERDUE'] as const;

export const PLATFORM_REPORTS_DATE_RANGES = [
  { value: 'today', labelKey: 'DATE_RANGE_TODAY' },
  { value: 'last_7_days', labelKey: 'DATE_RANGE_LAST_7_DAYS' },
  { value: 'last_30_days', labelKey: 'DATE_RANGE_LAST_30_DAYS' },
  { value: 'last_90_days', labelKey: 'DATE_RANGE_LAST_90_DAYS' },
  { value: 'this_year', labelKey: 'DATE_RANGE_THIS_YEAR' },
  { value: 'all_time', labelKey: 'DATE_RANGE_ALL_TIME' },
] as const;

export const DEFAULT_PLATFORM_REPORTS_FILTERS: SuperadminAnalyticsPlatformReportsFilters = {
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
  sortBy: 'createdDate',
  sortOrder: 'desc',
};

export const PLATFORM_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  ACTIVE: { bg: 'bg-success-bg border-border', text: 'text-success-text' },
  SUSPENDED: { bg: 'bg-warning-bg border-border', text: 'text-warning-text' },
  INACTIVE: { bg: 'bg-input border-border', text: 'text-text-secondary' },
  CHURNED: { bg: 'bg-danger-bg border-border', text: 'text-danger-text' },
};

export const PLATFORM_PAYMENT_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PAID: { bg: 'bg-success-bg border-border', text: 'text-success-text' },
  PENDING: { bg: 'bg-warning-bg border-border', text: 'text-warning-text' },
  FAILED: { bg: 'bg-danger-bg border-border', text: 'text-danger-text' },
  OVERDUE: { bg: 'bg-purple-bg border-border', text: 'text-purple-text' },
};
