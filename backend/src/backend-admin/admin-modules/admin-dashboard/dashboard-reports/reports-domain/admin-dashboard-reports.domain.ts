// RESPONSIBILITY: Pure domain models for dashboard analytics reports.
// FLOW: AdminDashboardReportsQueryController | AdminDashboardReportsRepository | AdminDashboardReportsService -> admin-dashboard-reports.domain.ts

export type AdminDashboardReportRange = 'thisMonth' | 'last3Months' | 'thisYear';

export interface AdminDashboardShiftOccupancyPoint {
  readonly shiftName: string;
  readonly capacity: number;
  readonly activeMembers: number;
  readonly occupancyPct: number;
}

export interface AdminDashboardBranchSummaryRow {
  readonly branchId: string;
  readonly branchName: string;
  readonly activeMembers: number;
  readonly occupiedSeats: number;
  readonly totalSeats: number;
  readonly revenueMinor: string;
  readonly expenseMinor: string;
  readonly refundMinor: string;
}

export interface AdminDashboardMonthlySeriesPoint {
  readonly month: string;
  readonly revenueMinor: string;
  readonly expenseMinor: string;
  readonly refundMinor: string;
  readonly newMembers: number;
  readonly exitedMembers: number;
}

export interface AdminDashboardReportsDomain {
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly range: AdminDashboardReportRange;
  readonly currencyCode: string;
  readonly totalRevenueMinor: string;
  readonly totalExpenseMinor: string;
  readonly totalRefundMinor: string;
  readonly netProfitMinor: string;
  readonly totalActiveMembers: number;
  readonly shiftOccupancy: readonly AdminDashboardShiftOccupancyPoint[];
  readonly branchSummary: readonly AdminDashboardBranchSummaryRow[];
  readonly monthlySeries: readonly AdminDashboardMonthlySeriesPoint[];
}
