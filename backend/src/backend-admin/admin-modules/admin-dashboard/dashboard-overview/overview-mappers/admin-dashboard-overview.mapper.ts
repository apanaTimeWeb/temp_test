// RESPONSIBILITY: Pure SQL-to-domain mappers and strict ISO calendar date helper for dashboard overview (Rule 89).
// FLOW: repositories | service -> admin-dashboard-overview.mapper.ts -> domain output

import {
  ADMIN_DASHBOARD_DEFAULT_CURRENCY,
  ADMIN_DASHBOARD_ISO_DATE_REGEX,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants.js';

import type { AdminDashboardOverviewDomain } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain.js';
import type {
  AdminDashboardBranchSummaryItem,
  AdminDashboardBranchSummarySqlRow,
  AdminDashboardOverviewSqlRow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types.js';

function toInt(val: number | string | null | undefined): number {
  const num = Number(val ?? 0);
  return Number.isFinite(num) ? Math.trunc(num) : 0;
}

function toMinorString(val: string | number | null | undefined): string {
  if (typeof val === 'string' && /^-?\d+$/.test(val.trim())) return val.trim();
  const num = Number(val ?? 0);
  return Number.isFinite(num) ? String(Math.trunc(num)) : '0';
}

export function isValidIsoCalendarDate(value: string): boolean {
  if (!ADMIN_DASHBOARD_ISO_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map((part) => Number.parseInt(part, 10));
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function mapOverviewSqlRowToDomain(
  row: AdminDashboardOverviewSqlRow | undefined,
  libraryId: string,
  branchId?: string,
): AdminDashboardOverviewDomain {
  return {
    libraryId,
    branchId: branchId ?? null,
    operatingBranches: toInt(row?.operating_branches),
    totalMembers: toInt(row?.total_members),
    activeMembers: toInt(row?.active_members),
    expiringMembers: toInt(row?.expiring_members),
    totalSeats: toInt(row?.total_seats),
    occupiedSeats: toInt(row?.occupied_seats),
    freeSeats: toInt(row?.free_seats),
    maintenanceSeats: toInt(row?.maintenance_seats),
    totalLockers: toInt(row?.total_lockers),
    occupiedLockers: toInt(row?.occupied_lockers),
    monthlyRevenueMinor: toMinorString(row?.monthly_revenue_minor),
    monthlyExpenseMinor: toMinorString(row?.monthly_expense_minor),
    pendingDuesMinor: toMinorString(row?.pending_dues_minor),
    openComplaints: toInt(row?.open_complaints),
    openEnquiries: toInt(row?.open_enquiries),
    unreadNotifications: toInt(row?.unread_notifications),
    currency: row?.currency?.trim() || ADMIN_DASHBOARD_DEFAULT_CURRENCY,
  };
}

export function mapBranchSummarySqlRowToDomain(row: AdminDashboardBranchSummarySqlRow): AdminDashboardBranchSummaryItem {
  return {
    branchId: row.branch_id,
    branchName: row.branch_name,
    city: row.city ?? null,
    managerName: row.manager_name ?? null,
    activeMembers: toInt(row.active_members),
    occupiedSeats: toInt(row.occupied_seats),
    totalSeats: toInt(row.total_seats),
    revenueMinor: toMinorString(row.revenue_minor),
    expensesMinor: toMinorString(row.expenses_minor),
    renewalRate: toInt(row.renewal_rate),
    openComplaints: toInt(row.open_complaints),
  };
}
