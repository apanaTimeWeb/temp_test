// RESPONSIBILITY: Fail-closed PostgreSQL read queries for superadmin dashboard overview KPIs and feeds (Rule 75 <= 200L).
// FLOW: SuperadminDashboardOverviewService -> SuperadminDashboardOverviewReadRepository -> PostgreSQL (same-DB read-only joins)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminDashboardOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview-exceptions.js';
import type {
  DashboardAuditRow,
  DashboardCountRow,
  DashboardExpiringSubRow,
  DashboardInvoiceAlertRow,
  DashboardLoginRow,
  DashboardOverviewSnapshot,
  DashboardRecentBranchRow,
  DashboardRecentLibraryRow,
  DashboardTicketRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';

export type {
  DashboardAuditRow,
  DashboardCountRow,
  DashboardExpiringSubRow,
  DashboardInvoiceAlertRow,
  DashboardLoginRow,
  DashboardOverviewSnapshot,
  DashboardRecentBranchRow,
  DashboardRecentLibraryRow,
  DashboardTicketRow,
};

@Injectable()
export class SuperadminDashboardOverviewReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  isDatabaseReady(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  private async runQuery<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminDashboardOverviewInternalException('PostgreSQL DataSource is not initialized for dashboard overview');
    }
    try {
      return (await this.dataSource.query(sql, params)) as T[];
    } catch (error: unknown) {
      if (error instanceof SuperadminDashboardOverviewInternalException) throw error;
      throw new SuperadminDashboardOverviewInternalException('Failed to query PostgreSQL metrics for dashboard overview');
    }
  }

  /**
   * Fetches deduplicated aggregate KPIs and recent activity feeds from PostgreSQL.
   */
  async fetchOverviewSnapshot(sinceDate?: Date | null): Promise<DashboardOverviewSnapshot> {
    const pingStartedAt = Date.now();
    await this.runQuery<{ ok: number }>('SELECT 1 AS ok');
    const dbLatencyMs = Math.max(1, Date.now() - pingStartedAt);
    const sinceIso = sinceDate ? sinceDate.toISOString() : null;
    const sinceParam = sinceIso ? [sinceIso] : [];
    const libFilter = sinceIso ? 'AND l.created_at >= $1::timestamptz' : '';
    const branchFilter = sinceIso ? 'AND b.created_at >= $1::timestamptz' : '';
    const loginFilter = sinceIso ? 'WHERE ula.created_at >= $1::timestamptz' : '';
    const ticketFilter = sinceIso ? 'AND t.updated_at >= $1::timestamptz' : '';
    const auditFilter = sinceIso ? 'WHERE occurred_at >= $1::timestamptz' : '';

    const [[libStats], [branchStats], [adminStats], [staffStats], [subStats], [ticketStats], [sessionStats]] =
      await Promise.all([
        this.runQuery<DashboardCountRow>(
          `SELECT count(*)::int AS total, count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active, count(*) FILTER (WHERE UPPER(status) = 'SUSPENDED')::int AS suspended FROM public.libraries WHERE deleted_at IS NULL`,
        ),
        this.runQuery<DashboardCountRow>(
          `SELECT count(*)::int AS total, count(*) FILTER (WHERE LOWER(status) = 'active')::int AS active FROM public.branches WHERE deleted_at IS NULL`,
        ),
        this.runQuery<DashboardCountRow>(
          `SELECT count(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'admin'`,
        ),
        this.runQuery<DashboardCountRow>(
          `SELECT count(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'manager'`,
        ),
        this.runQuery<DashboardCountRow>(
          `SELECT count(*) FILTER (WHERE UPPER(status) IN ('ACTIVE', 'TRIAL'))::int AS active,
                  ROUND(COALESCE(SUM(CASE WHEN UPPER(status) IN ('ACTIVE', 'TRIAL') THEN
                    CASE billing_cycle WHEN 'YEARLY' THEN COALESCE(recurring_amount_minor, 0)::numeric / 1200
                      WHEN 'HALF_YEARLY' THEN COALESCE(recurring_amount_minor, 0)::numeric / 600
                      ELSE COALESCE(recurring_amount_minor, 0)::numeric / 100 END
                  ELSE 0 END), 0), 0)::bigint AS mrr_inr
           FROM public.superadmin_saas_subscriptions WHERE deleted_at IS NULL`,
        ),
        this.runQuery<DashboardCountRow>(
          `SELECT count(*) FILTER (WHERE LOWER(COALESCE(status, 'Open')) IN ('open', 'in-progress', 'reopened', 'escalated'))::int AS active FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL`,
        ),
        this.runQuery<DashboardCountRow>(
          `SELECT count(*) FILTER (WHERE status = 'ACTIVE')::int AS active FROM public.user_sessions`,
        ),
      ]);

    const [recentLibRows, recentBranchRows, loginRows, pendingBranchRows, openTicketRows, auditRows, failedInvoiceRows, expiringSubRows] =
      await Promise.all([
        this.runQuery<DashboardRecentLibraryRow>(
          `SELECT l.id::text AS id, l.name, l.owner_name, l.city, l.status, l.created_at, p.name AS plan_name,
                  (SELECT count(*)::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL) AS branch_count,
                  COALESCE((SELECT SUM(COALESCE(b.capacity, 0))::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL), 0) AS total_seats
           FROM public.libraries l
           LEFT JOIN LATERAL (
             SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
             WHERE s.library_id = l.id AND s.deleted_at IS NULL AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
             ORDER BY s.updated_at DESC, s.id DESC LIMIT 1
           ) sub ON TRUE
           LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
           WHERE l.deleted_at IS NULL ${libFilter}
           ORDER BY l.created_at DESC, l.id DESC LIMIT 10`,
          sinceParam,
        ),
        this.runQuery<DashboardRecentBranchRow>(
          `SELECT b.id::text AS id, b.library_id::text AS library_id, b.name, b.city, b.capacity, b.status, b.created_at, l.name AS library_name,
                  (SELECT COALESCE(u.display_name, u.email) FROM public.branch_manager_assignments bma JOIN public.users u ON u.id = bma.user_id AND u.deleted_at IS NULL
                   WHERE bma.branch_id = b.id AND bma.deleted_at IS NULL AND (bma.ends_at IS NULL OR bma.ends_at > NOW()) ORDER BY bma.starts_at DESC LIMIT 1) AS manager_name
           FROM public.branches b LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
           WHERE b.deleted_at IS NULL ${branchFilter}
           ORDER BY b.created_at DESC, b.id DESC LIMIT 10`,
          sinceParam,
        ),
        this.runQuery<DashboardLoginRow>(
          `SELECT ula.id::text AS id, u.email, u.display_name, ula.ip_address::text AS ip_address, ula.device, ula.browser,
                  (SELECT l.name FROM public.role_user_assignments rua JOIN public.libraries l ON l.id = rua.library_id WHERE rua.user_id = u.id AND rua.deleted_at IS NULL AND l.deleted_at IS NULL ORDER BY rua.created_at DESC LIMIT 1) AS library_name,
                  ula.status, ula.created_at
           FROM public.user_login_attempts ula LEFT JOIN public.users u ON u.id = ula.user_id
           ${loginFilter} ORDER BY ula.created_at DESC, ula.id DESC LIMIT 10`,
          sinceParam,
        ),
        this.runQuery<DashboardRecentBranchRow>(
          `SELECT b.id::text AS id, b.library_id::text AS library_id, b.name, b.city, b.capacity, b.status, b.created_at, l.name AS library_name
           FROM public.branches b LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
           WHERE b.deleted_at IS NULL AND LOWER(b.status) IN ('pending', 'setup', 'draft') ${branchFilter}
           ORDER BY b.created_at DESC, b.id DESC LIMIT 10`,
          sinceParam,
        ),
        this.runQuery<DashboardTicketRow>(
          `SELECT t.id::text AS id, t.library_id::text AS library_id, COALESCE(NULLIF(t.tenant_name, ''), l.name) AS library_name,
                  (SELECT p.name FROM public.superadmin_saas_subscriptions s JOIN public.superadmin_saas_plans p ON p.id = s.plan_id WHERE s.library_id::text = t.library_id::text AND s.deleted_at IS NULL AND p.deleted_at IS NULL ORDER BY s.created_at DESC LIMIT 1) AS current_plan,
                  t.subject, t.priority, t.status, t.category, NULL::timestamptz AS sla_due_at, t.created_at, t.updated_at
           FROM public.superadmin_support_tickets_records t LEFT JOIN public.libraries l ON l.id::text = t.library_id::text AND l.deleted_at IS NULL
           WHERE t.deleted_at IS NULL AND LOWER(COALESCE(t.status, 'Open')) IN ('open', 'in-progress', 'reopened', 'escalated') ${ticketFilter}
           ORDER BY t.updated_at DESC, t.id DESC LIMIT 10`,
          sinceParam,
        ),
        this.runQuery<DashboardAuditRow>(
          `SELECT id::text AS id, actor_id::text AS actor_id, actor_role, operation, outcome, ip_address, occurred_at
           FROM public.audit_logs ${auditFilter} ORDER BY occurred_at DESC, id DESC LIMIT 15`,
          sinceParam,
        ),
        this.runQuery<DashboardInvoiceAlertRow>(
          `SELECT inv.id::text AS id, l.name AS library_name, inv.amount_minor, inv.currency, inv.payment_status, inv.updated_at
           FROM public.superadmin_billing_invoices inv LEFT JOIN public.libraries l ON l.id = inv.library_id AND l.deleted_at IS NULL
           WHERE inv.deleted_at IS NULL AND UPPER(COALESCE(inv.payment_status, '')) IN ('FAILED', 'OVERDUE', 'PAST_DUE')
           ORDER BY inv.updated_at DESC, inv.id DESC LIMIT 5`,
        ),
        this.runQuery<DashboardExpiringSubRow>(
          `SELECT s.id::text AS id, l.name AS library_name, p.name AS plan_name, s.expires_at
           FROM public.superadmin_saas_subscriptions s LEFT JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           WHERE s.deleted_at IS NULL AND UPPER(s.status) IN ('ACTIVE', 'TRIAL') AND s.expires_at IS NOT NULL AND s.expires_at <= NOW() + INTERVAL '7 days'
           ORDER BY s.expires_at ASC, s.id ASC LIMIT 5`,
        ),
      ]);

    return {
      dbLatencyMs, libStats, branchStats, adminStats, staffStats, subStats, ticketStats, sessionStats,
      recentLibRows, pendingBranchRows, recentBranchRows, openTicketRows, loginRows, auditRows, failedInvoiceRows, expiringSubRows,
    };
  }
}
