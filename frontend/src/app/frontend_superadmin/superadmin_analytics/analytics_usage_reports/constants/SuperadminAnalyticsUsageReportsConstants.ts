// constants/SuperadminAnalyticsUsageReportsConstants.ts
// Constants, lookup tables, and default values for Superadmin Usage Reports

export const USAGE_REPORTS_DATE_RANGES = [
  { value: 'TODAY', labelKey: 'DATE_RANGE_TODAY' },
  { value: 'THIS_WEEK', labelKey: 'DATE_RANGE_THIS_WEEK' },
  { value: 'THIS_MONTH', labelKey: 'DATE_RANGE_THIS_MONTH' },
  { value: 'LAST_MONTH', labelKey: 'DATE_RANGE_LAST_MONTH' },
  { value: 'LAST_90_DAYS', labelKey: 'DATE_RANGE_LAST_90_DAYS' },
  { value: 'THIS_YEAR', labelKey: 'DATE_RANGE_THIS_YEAR' },
  { value: 'ALL_TIME', labelKey: 'DATE_RANGE_ALL_TIME' },
] as const;

export const DEFAULT_USAGE_REPORTS_FILTERS = {
  dateRange: 'THIS_MONTH',
  libraryId: 'ALL',
  branchId: 'ALL',
  plan: 'ALL',
  status: 'ALL',
  adminId: 'ALL',
  paymentStatus: 'ALL',
  searchQuery: '',
  page: 1,
  limit: 10,
  sortBy: 'membersCount',
  sortOrder: 'desc' as const,
};

export const USAGE_FALLBACK_STATUSES = [
  'ACTIVE',
  'PROVISIONING',
  'SUSPENDED',
  'DORMANT',
] as const;

export const USAGE_FALLBACK_PAYMENT_STATUSES = [
  'PAID',
  'PENDING',
  'OVERDUE',
] as const;
