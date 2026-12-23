// RESPONSIBILITY: Shared TypeScript row contracts for dashboard-overview.
// FLOW: SuperadminDashboardOverviewReadRepository | SuperadminDashboardOverviewService -> superadmin-dashboard-overview-types.ts

export interface DashboardCountRow {
  total?: string | number;
  active?: string | number;
  suspended?: string | number;
  mrr_inr?: string | number;
}

export interface DashboardRecentLibraryRow {
  id: string;
  name: string;
  owner_name: string | null;
  city: string;
  status: string;
  plan_name: string | null;
  created_at: string;
  branch_count: number;
  total_seats?: number;
  student_count?: number;
  configured_seats?: number;
}

export interface DashboardRecentBranchRow {
  id: string;
  library_id?: string | null;
  name: string;
  city: string;
  capacity: number | null;
  status: string;
  created_at: string;
  library_name: string | null;
  manager_name?: string | null;
  manager_scope?: string | null;
  configured_seats?: number;
}

export interface DashboardLoginRow {
  id: string;
  email: string | null;
  display_name: string | null;
  role_name?: string | null;
  library_name?: string | null;
  ip_address?: string | null;
  device?: string | null;
  browser?: string | null;
  status: string;
  created_at: string;
}

export interface DashboardTicketRow {
  id: string;
  library_id?: string | null;
  library_name: string | null;
  current_plan?: string | null;
  subject: string | null;
  priority: string | null;
  status: string | null;
  category: string | null;
  sla_due_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardQuotaRequestRow {
  id: string;
  library_id: string | null;
  library_name: string | null;
  plan_name: string | null;
  resource_type: string | null;
  current_limit: number | null;
  requested_limit: number | null;
  unit: string | null;
  addon_fee_monthly_inr: string | number | null;
  requested_at: string | null;
  submitted_at: string | null;
  updated_at: string;
}

export interface DashboardFailedJobRow {
  id: string;
  event_type: string;
  status: string;
  attempt_count: number;
  updated_at: string;
  created_at: string;
}

export interface DashboardBackupRow {
  created_at: string;
  size_bytes: string | number | null;
  verification_status: string | null;
}

export interface DashboardPgActivityRow {
  total: string | number;
  active: string | number;
}

export interface DashboardInvoiceAlertRow {
  id: string;
  library_name: string | null;
  amount_minor: string | number | null;
  currency: string | null;
  payment_status: string | null;
  updated_at: string;
}

export interface DashboardExpiringSubRow {
  id: string;
  library_name: string | null;
  plan_name: string | null;
  expires_at: string;
}

export interface DashboardAuditRow {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  operation: string;
  outcome: string;
  ip_address: string | null;
  occurred_at: string;
}

export interface DashboardFilterCriteria {
  readonly timeRange: string;
  readonly sinceDate: Date | null;
  readonly untilDate: Date | null;
  readonly libraryId: string | null;
  readonly branchId: string | null;
  readonly planId: string | null;
  readonly status: string | null;
}

export interface DashboardFilterOptionRow {
  value: string;
  label: string;
  library_id?: string | null;
}

export interface DashboardOverviewSnapshot {
  dbLatencyMs: number;
  libStats?: DashboardCountRow;
  branchStats?: DashboardCountRow;
  adminStats?: DashboardCountRow;
  staffStats?: DashboardCountRow;
  subStats?: DashboardCountRow;
  ticketStats?: DashboardCountRow;
  sessionStats?: DashboardCountRow;
  failedJobStats?: DashboardCountRow;
  pgActivity?: DashboardPgActivityRow;
  latestBackup?: DashboardBackupRow | null;
  recentLibRows: DashboardRecentLibraryRow[];
  pendingBranchRows: DashboardRecentBranchRow[];
  recentBranchRows: DashboardRecentBranchRow[];
  openTicketRows: DashboardTicketRow[];
  quotaRequestRows?: DashboardQuotaRequestRow[];
  loginRows: DashboardLoginRow[];
  auditRows: DashboardAuditRow[];
  superadminAuditRows?: DashboardAuditRow[];
  failedInvoiceRows?: DashboardInvoiceAlertRow[];
  expiringSubRows?: DashboardExpiringSubRow[];
  failedJobRows?: DashboardFailedJobRow[];
  accountOptionRows?: DashboardFilterOptionRow[];
  branchOptionRows?: DashboardFilterOptionRow[];
  planOptionRows?: DashboardFilterOptionRow[];
}
