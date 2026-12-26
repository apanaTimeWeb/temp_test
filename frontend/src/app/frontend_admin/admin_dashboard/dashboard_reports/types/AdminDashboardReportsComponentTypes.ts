// RESPONSIBILITY: Shared TypeScript types, sort unions, and component prop interfaces for admin_dashboard/dashboard_reports.
import type { ReactNode } from 'react';

export const ADMIN_DASHBOARD_REPORTS_SCENARIO_NAMES = [
  'ACTIVE_RECORDS',
  'EMPTY_DATA',
  'SERVER_500_ERROR',
  'NETWORK_TIMEOUT',
  'UNAUTHORIZED_401',
  'FORBIDDEN_403',
  'NETWORK_ERROR',
  'INVALID_RESPONSE',
] as const;

export type AdminDashboardReportsScenarioName = (typeof ADMIN_DASHBOARD_REPORTS_SCENARIO_NAMES)[number];
export type AdminDashboardReportsAnalyticsScenario = AdminDashboardReportsScenarioName;

export type AdminDashboardReportsReportCategory = 'members' | 'finance' | 'seats_shifts' | 'accounts_assets' | 'staff';
export type AdminDashboardReportsAnalyticsKpiValueKind = 'currency' | 'count';
export type AdminDashboardReportsAnalyticsOccupancyItemToken = 'chart-primary' | 'chart-success' | 'chart-warning' | 'chart-info' | 'chart-danger' | 'chart-secondary';
export type AdminDashboardReportsAnalyticsRange = 'thisMonth' | 'last3Months' | 'thisYear';
export type AdminDashboardReportsBranchSortField = 'branch' | 'revenueMinor' | 'expenseMinor' | 'profit' | 'students' | 'occupancy';
export type AdminDashboardReportsSortDirection = 'asc' | 'desc';

/** Source-bounded response record. No undeclared production DTO fields are inferred. */
export interface AdminDashboardReportsAnalyticsApiRecord {
  id?: string | number;
  [key: string]: unknown;
}

/** Metadata-only catalog entry; it cannot be exported as a live report. */
export type AdminDashboardReportsReport = {
  id: string;
  titleKey: string;
  descriptionKey: string;
  category: AdminDashboardReportsReportCategory;
  dataStatus: 'contract_pending';
  exportable: false;
};

export interface AdminDashboardReportsAnalyticsKpi {
  label: string;
  amountMinor: number | null;
  count: number | null;
  trend: { value: string; up: boolean };
  sub: string;
  valueKind: AdminDashboardReportsAnalyticsKpiValueKind;
}

export interface AdminDashboardReportsAnalyticsIncomeExpensePoint {
  month: string;
  incomeMinor: number;
  expenseMinor: number;
  refundMinor?: number;
}

export interface AdminDashboardReportsAnalyticsOccupancyItem {
  name: string;
  value: number;
  token: AdminDashboardReportsAnalyticsOccupancyItemToken;
}

export interface AdminDashboardReportsAnalyticsRevenuePoint {
  month: string;
  revenueMinor: number;
}

export interface AdminDashboardReportsAnalyticsStudentGrowthPoint {
  month: string;
  joined: number;
  exited: number;
}

export interface AdminDashboardReportsAnalyticsBranchSummary {
  branchId?: string;
  branch: string;
  revenueMinor: number;
  expenseMinor: number;
  refundMinor?: number;
  students: number;
  occupancy: number;
}

export interface AdminDashboardReportsAnalyticsDataset {
  currencyCode: string;
  totalRefundMinor?: number;
  kpis: AdminDashboardReportsAnalyticsKpi[];
  incomeVsExpense: Record<AdminDashboardReportsAnalyticsRange, AdminDashboardReportsAnalyticsIncomeExpensePoint[]>;
  shiftOccupancy: AdminDashboardReportsAnalyticsOccupancyItem[];
  revenueTrend: Record<AdminDashboardReportsAnalyticsRange, AdminDashboardReportsAnalyticsRevenuePoint[]>;
  studentGrowth: Record<AdminDashboardReportsAnalyticsRange, AdminDashboardReportsAnalyticsStudentGrowthPoint[]>;
  branchSummary: AdminDashboardReportsAnalyticsBranchSummary[];
}

export interface AdminDashboardReportsAnalyticsPageHeaderSectionProps {
  range: AdminDashboardReportsAnalyticsRange;
  onRangeChange: (range: AdminDashboardReportsAnalyticsRange) => void;
  branch: string;
  branchOptions: readonly string[];
  onBranchChange: (branch: string) => void;
  onPrint: () => void;
  onExportCsv: () => void;
  isExportDisabled?: boolean;
}

export interface AdminDashboardReportsAnalyticsPrimaryChartsGridProps {
  data: AdminDashboardReportsAnalyticsDataset;
  range: AdminDashboardReportsAnalyticsRange;
  locale: string;
}

export interface AdminDashboardReportsAnalyticsSecondaryInsightsSectionProps {
  data: AdminDashboardReportsAnalyticsDataset;
  range: AdminDashboardReportsAnalyticsRange;
  locale: string;
  branches: readonly AdminDashboardReportsAnalyticsBranchSummary[];
}

export interface AdminDashboardReportsBranchSummaryTableProps {
  branches: readonly AdminDashboardReportsAnalyticsBranchSummary[];
  currencyCode: string;
  locale: string;
}

export interface AdminDashboardReportsSectionErrorBoundaryProps {
  sectionName: string;
  children: ReactNode;
}

export interface AdminDashboardReportsAnalyticsHarnessProps {
  children: ReactNode;
  scenario?: AdminDashboardReportsAnalyticsScenario;
}
