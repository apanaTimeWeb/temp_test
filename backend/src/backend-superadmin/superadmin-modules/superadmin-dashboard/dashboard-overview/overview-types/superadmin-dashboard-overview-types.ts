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
}

export interface DashboardLoginRow {
  id: string;
  email: string | null;
  display_name: string | null;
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

export interface DashboardOverviewSnapshot {
  dbLatencyMs: number;
  libStats?: DashboardCountRow;
  branchStats?: DashboardCountRow;
  adminStats?: DashboardCountRow;
  staffStats?: DashboardCountRow;
  subStats?: DashboardCountRow;
  ticketStats?: DashboardCountRow;
  sessionStats?: DashboardCountRow;
  recentLibRows: DashboardRecentLibraryRow[];
  pendingBranchRows: DashboardRecentBranchRow[];
  recentBranchRows: DashboardRecentBranchRow[];
  openTicketRows: DashboardTicketRow[];
  loginRows: DashboardLoginRow[];
  auditRows: DashboardAuditRow[];
  failedInvoiceRows?: DashboardInvoiceAlertRow[];
  expiringSubRows?: DashboardExpiringSubRow[];
}
