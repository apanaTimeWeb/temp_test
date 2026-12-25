// RESPONSIBILITY: Pure SQL-to-domain mappers with BigInt minor-unit precision for dashboard reports (Rule 89).
// FLOW: read.repository.ts -> admin-dashboard-reports.mapper.ts -> domain output

import { ADMIN_DASHBOARD_REPORTS_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';

import type {
  AdminDashboardBranchSummaryRow,
  AdminDashboardMonthlySeriesPoint,
  AdminDashboardShiftOccupancyPoint,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';
import type {
  AdminDashboardBranchSumSqlRow,
  AdminDashboardMonthlySqlRow,
  AdminDashboardShiftOccSqlRow,
  AdminDashboardTotalsSqlRow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-types/admin-dashboard-reports.types.js';

function toInt(val: number | string | null | undefined): number {
  const num = Number(val ?? 0);
  return Number.isFinite(num) ? Math.trunc(num) : 0;
}

function toMinorString(val: string | number | null | undefined): string {
  if (typeof val === 'string' && /^-?\d+$/.test(val.trim())) return val.trim();
  const num = Number(val ?? 0);
  return Number.isFinite(num) ? String(Math.trunc(num)) : '0';
}

export function mapReportTotalsRow(row: AdminDashboardTotalsSqlRow | undefined): {
  currencyCode: string;
  totalRevenueMinor: string;
  totalExpenseMinor: string;
  totalRefundMinor: string;
  netProfitMinor: string;
  totalActiveMembers: number;
} {
  const revStr = toMinorString(row?.total_revenue_minor);
  const expStr = toMinorString(row?.total_expense_minor);
  const refStr = toMinorString(row?.total_refund_minor);
  return {
    currencyCode: row?.currency_code?.trim() || ADMIN_DASHBOARD_REPORTS_DEFAULT_CURRENCY,
    totalRevenueMinor: revStr,
    totalExpenseMinor: expStr,
    totalRefundMinor: refStr,
    netProfitMinor: (BigInt(revStr) - BigInt(expStr) - BigInt(refStr)).toString(),
    totalActiveMembers: toInt(row?.total_active_members),
  };
}

export function mapShiftOccupancyRow(row: AdminDashboardShiftOccSqlRow): AdminDashboardShiftOccupancyPoint {
  const capacity = toInt(row.capacity);
  const activeMembers = toInt(row.active_members);
  return {
    shiftName: row.shift_name,
    capacity,
    activeMembers,
    occupancyPct: capacity > 0 ? Math.round((activeMembers * 100) / capacity) : 0,
  };
}

export function mapBranchSummaryReportRow(row: AdminDashboardBranchSumSqlRow): AdminDashboardBranchSummaryRow {
  return {
    branchId: row.branch_id,
    branchName: row.branch_name,
    activeMembers: toInt(row.active_members),
    occupiedSeats: toInt(row.occupied_seats),
    totalSeats: toInt(row.total_seats),
    revenueMinor: toMinorString(row.revenue_minor),
    expenseMinor: toMinorString(row.expense_minor),
    refundMinor: toMinorString(row.refund_minor),
  };
}

export function mapMonthlySeriesRow(row: AdminDashboardMonthlySqlRow): AdminDashboardMonthlySeriesPoint {
  return {
    month: row.month_key,
    revenueMinor: toMinorString(row.revenue_minor),
    expenseMinor: toMinorString(row.expense_minor),
    refundMinor: toMinorString(row.refund_minor),
    newMembers: toInt(row.new_members),
    exitedMembers: toInt(row.exited_members),
  };
}
