// RESPONSIBILITY: Local SQL row, window option, branch summary, and validation error types for dashboard overview.
// FLOW: mappers | repositories | service | controllers -> admin-dashboard-overview.types.ts

export interface DashboardWindowOptions {
  readonly range?: string;
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface AdminDashboardOverviewSqlRow {
  operating_branches: number | string;
  total_members: number | string;
  active_members: number | string;
  expiring_members: number | string;
  total_seats: number | string;
  occupied_seats: number | string;
  free_seats: number | string;
  maintenance_seats: number | string;
  total_lockers: number | string;
  occupied_lockers: number | string;
  monthly_revenue_minor: string | number;
  monthly_expense_minor: string | number;
  pending_dues_minor: string | number;
  open_complaints: number | string;
  open_enquiries: number | string;
  unread_notifications: number | string;
  currency?: string | null;
}

export interface AdminDashboardBranchSummarySqlRow {
  branch_id: string;
  branch_name: string;
  city: string | null;
  manager_name: string | null;
  active_members: number | string;
  renewal_rate: number | string | null;
  occupied_seats: number | string;
  total_seats: number | string;
  revenue_minor: string | number;
  expenses_minor: string | number;
  open_complaints: number | string | null;
  currency?: string | null;
}

export interface AdminDashboardBranchSummaryItem {
  readonly branchId: string;
  readonly branchName: string;
  readonly city: string | null;
  readonly managerName: string | null;
  readonly activeMembers: number;
  readonly occupiedSeats: number;
  readonly totalSeats: number;
  readonly revenueMinor: string;
  readonly expensesMinor: string;
  readonly renewalRate: number;
  readonly openComplaints: number;
}

export interface AdminDashboardBranchSummaryResult {
  readonly currency: string;
  readonly branchSummary: AdminDashboardBranchSummaryItem[];
}

export interface AdminDashboardOverviewValidationError {
  readonly field: string;
  readonly message: string;
}
