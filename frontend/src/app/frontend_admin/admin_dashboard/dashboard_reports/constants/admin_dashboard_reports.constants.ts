// RESPONSIBILITY: Static UI constants and translation key maps for admin_dashboard/dashboard_reports.
import type {
  AdminDashboardReportsAnalyticsDataset,
  AdminDashboardReportsAnalyticsRange,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { StatusCodes } from 'http-status-codes';

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS: ReadonlyArray<{ key: AdminDashboardReportsAnalyticsRange }> = [
  { key: 'thisMonth' },
  { key: 'last3Months' },
  { key: 'thisYear' },
];

export const ADMIN_DASHBOARD_REPORTS_DEFAULT_RANGE: AdminDashboardReportsAnalyticsRange = 'last3Months';
export const ADMIN_DASHBOARD_REPORTS_ALL_BRANCHES_LABEL = 'All Branches';
export const ADMIN_DASHBOARD_REPORTS_BRANCH_PAGE_SIZE = 10;

export const ADMIN_DASHBOARD_REPORTS_HTTP_STATUS = {
  OK: StatusCodes.OK,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_EMPTY_DATA: AdminDashboardReportsAnalyticsDataset = {
  currencyCode: 'INR',
  kpis: [],
  incomeVsExpense: { thisMonth: [], last3Months: [], thisYear: [] },
  shiftOccupancy: [],
  revenueTrend: { thisMonth: [], last3Months: [], thisYear: [] },
  studentGrowth: { thisMonth: [], last3Months: [], thisYear: [] },
  branchSummary: [],
};

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_LABEL_KEYS: Record<
  AdminDashboardReportsAnalyticsRange,
  'RANGE_THIS_MONTH' | 'RANGE_LAST_THREE_MONTHS' | 'RANGE_THIS_YEAR'
> = {
  thisMonth: 'RANGE_THIS_MONTH',
  last3Months: 'RANGE_LAST_THREE_MONTHS',
  thisYear: 'RANGE_THIS_YEAR',
};

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_KPI_LABEL_KEYS = {
  'Total Revenue This Month': 'KPI_TOTAL_REVENUE_THIS_MONTH',
  'Total Revenue (3 Months)': 'KPI_TOTAL_REVENUE_LAST_THREE_MONTHS',
  'Total Revenue This Year': 'KPI_TOTAL_REVENUE_THIS_YEAR',
  'Total Expenses': 'KPI_TOTAL_EXPENSES',
  'Net Profit': 'KPI_NET_PROFIT',
  'Active Students': 'KPI_ACTIVE_STUDENTS',
} as const;

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_KPI_SUB_KEYS = {
  'Gross fees collected': 'KPI_SUB_GROSS_FEES',
  'Rent + Utilities + Staff': 'KPI_SUB_RENT_UTILITIES_STAFF',
  'Revenue minus expenses': 'KPI_SUB_REVENUE_MINUS_EXPENSES',
  'Currently enrolled': 'KPI_SUB_CURRENTLY_ENROLLED',
} as const;

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_KPI_TREND_KEYS = {
  '12% vs last month': 'KPI_TREND_REVENUE',
  '4% vs last month': 'KPI_TREND_EXPENSES',
  '18% vs last month': 'KPI_TREND_PROFIT',
  '8% vs last month': 'KPI_TREND_STUDENTS',
} as const;

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_OCCUPANCY_LABEL_KEYS = {
  Morning: 'SHIFT_MORNING',
  Afternoon: 'SHIFT_AFTERNOON',
  Evening: 'SHIFT_EVENING',
  Night: 'SHIFT_NIGHT',
  'Full Day': 'SHIFT_FULL_DAY',
} as const;

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_PERIOD_LABEL_KEYS = {
  W1: 'WEEK_1', W2: 'WEEK_2', W3: 'WEEK_3', W4: 'WEEK_4',
  Jan: 'MONTH_JAN', Feb: 'MONTH_FEB', Mar: 'MONTH_MAR', Apr: 'MONTH_APR',
  May: 'MONTH_MAY', Jun: 'MONTH_JUN', Jul: 'MONTH_JUL', Aug: 'MONTH_AUG',
  Sep: 'MONTH_SEP', Oct: 'MONTH_OCT', Nov: 'MONTH_NOV', Dec: 'MONTH_DEC',
} as const;

export const ADMIN_DASHBOARD_REPORTS_SKELETON_SLOTS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;
export const ADMIN_DASHBOARD_REPORTS_CHART_SLOTS = ['chart-1', 'chart-2', 'chart-3', 'chart-4'] as const;
export const ADMIN_DASHBOARD_REPORTS_TABLE_SLOTS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'] as const;
