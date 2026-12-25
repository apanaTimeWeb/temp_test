// RESPONSIBILITY: Local SQL row and validation error types for dashboard reports.
// FLOW: mappers | repositories | service -> admin-dashboard-reports.types.ts

export interface AdminDashboardTotalsSqlRow {
  total_revenue_minor: string | number;
  total_expense_minor: string | number;
  total_refund_minor?: string | number | null;
  total_active_members?: number | string | null;
  currency_code?: string | null;
}

export interface AdminDashboardShiftOccSqlRow {
  shift_name: string;
  capacity: number | string;
  active_members: number | string;
}

export interface AdminDashboardBranchSumSqlRow {
  branch_id: string;
  branch_name: string;
  active_members: number | string;
  occupied_seats: number | string;
  total_seats: number | string;
  revenue_minor: string | number;
  expense_minor: string | number | null;
  refund_minor?: string | number | null;
}

export interface AdminDashboardMonthlySqlRow {
  month_key: string;
  revenue_minor: string | number;
  expense_minor: string | number;
  refund_minor?: string | number | null;
  new_members: number | string;
  exited_members: number | string | null;
}

export interface AdminDashboardReportsValidationError {
  readonly field: string;
  readonly message: string;
}
