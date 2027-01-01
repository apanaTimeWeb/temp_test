// RESPONSIBILITY: Fail-closed PostgreSQL read queries for superadmin dashboard overview honoring all filters (Rule 75 <= 200L).
// FLOW: SuperadminDashboardOverviewService -> ReadRepository -> where.helper / sql.helper -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminDashboardOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview-exceptions.js';
import {
  LATEST_BACKUP_SQL, OPEN_TICKET_STATUSES_SQL, PLATFORM_AUDIT_SQL,
  RECENT_BRANCHES_SQL, RECENT_LIBRARIES_SQL, RECENT_LOGINS_SQL, SUPERADMIN_AUDIT_SQL,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-sql.helper.js';
import {
  buildAuditClause, buildBranchClause, buildLibraryClause, buildLoginClause,
  buildRoleAssignmentClause, buildSessionClause, buildSubscriptionClause, buildTicketClause,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-where.helper.js';
import type {
  DashboardAuditRow, DashboardBackupRow, DashboardCountRow, DashboardExpiringSubRow,
  DashboardFailedJobRow, DashboardFilterCriteria, DashboardFilterOptionRow, DashboardInvoiceAlertRow,
  DashboardLoginRow, DashboardOverviewSnapshot, DashboardPgActivityRow,
  DashboardRecentBranchRow, DashboardRecentLibraryRow, DashboardTicketRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview-types.js';

export type { DashboardOverviewSnapshot, DashboardFilterCriteria };

const EMPTY_CRITERIA: DashboardFilterCriteria = {
  timeRange: 'all', sinceDate: null, untilDate: null, libraryId: null, branchId: null, planId: null, status: null,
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

  /** Fetches filtered aggregate KPIs, infra telemetry, split activity feeds, and full DB filter options. */
  async fetchOverviewSnapshot(input?: Date | null | DashboardFilterCriteria): Promise<DashboardOverviewSnapshot> {
    const pingStartedAt = Date.now();
    await this.runQuery<{ ok: number }>('SELECT 1 AS ok');
    const dbLatencyMs = Math.max(1, Date.now() - pingStartedAt);
    const c: DashboardFilterCriteria =
      input instanceof Date ? { ...EMPTY_CRITERIA, timeRange: 'custom', sinceDate: input } : input ?? EMPTY_CRITERIA;

    const libW = buildLibraryClause(c);
    const brW = buildBranchClause(c, true);
    const pendBrW = buildBranchClause(c, false);
    const roleW = buildRoleAssignmentClause(c);
    const subW = buildSubscriptionClause(c);
    const sessW = buildSessionClause(c);
    const tktW = buildTicketClause(c);
    const loginW = buildLoginClause(c);
    const alertLoginW = c.loginRole ? buildLoginClause({ ...c, loginRole: null }) : null;
    const auditW = buildAuditClause(c);
    const invLibAnd = c.libraryId ? 'AND inv.library_id = $1::text' : '';
    const invParams = c.libraryId ? [c.libraryId] : [];
    const expSubAnd = c.libraryId ? 'AND s.library_id = $1::uuid' : '';
    const expSubParams = c.libraryId ? [c.libraryId] : [];

    const [
      [libStats], [branchStats], [adminStats], [staffStats], [subStats],
      [ticketStats], [sessionStats], [failedJobStats], [pgActivity], [latestBackup],
    ] = await Promise.all([
      this.runQuery<DashboardCountRow>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE UPPER(l.status) = 'ACTIVE')::int AS active, count(*) FILTER (WHERE UPPER(l.status) = 'SUSPENDED')::int AS suspended FROM public.libraries l WHERE l.deleted_at IS NULL ${libW.andSql}`, libW.params),
      this.runQuery<DashboardCountRow>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE LOWER(b.status) = 'active')::int AS active FROM public.branches b INNER JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL WHERE b.deleted_at IS NULL ${brW.andSql}`, brW.params),
      this.runQuery<DashboardCountRow>(`SELECT count(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'admin' ${roleW.andSql}`, roleW.params),
      this.runQuery<DashboardCountRow>(`SELECT count(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'manager' ${roleW.andSql}`, roleW.params),
      this.runQuery<DashboardCountRow>(
        `SELECT count(*) FILTER (WHERE UPPER(s.status) IN ('ACTIVE', 'TRIAL') AND (s.starts_at IS NULL OR s.starts_at <= NOW()) AND (s.expires_at IS NULL OR s.expires_at > NOW()))::int AS active,
                (ROUND(COALESCE(SUM(CASE WHEN UPPER(s.status) IN ('ACTIVE', 'TRIAL')
                  AND (s.starts_at IS NULL OR s.starts_at <= NOW())
                  AND (s.expires_at IS NULL OR s.expires_at > NOW())
                  AND UPPER(COALESCE(NULLIF(BTRIM(s.currency), ''), 'INR')) = 'INR' THEN
                  CASE UPPER(COALESCE(s.billing_cycle, 'MONTHLY'))
                    WHEN 'YEARLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 12)
                    WHEN 'HALF_YEARLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 6)
                    WHEN 'QUARTERLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 3)
                    ELSE COALESCE(s.recurring_amount_minor, 0)::numeric END
                ELSE 0 END), 0), 0)::bigint / 100.0)::numeric AS mrr_inr
         FROM public.superadmin_saas_subscriptions s INNER JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL WHERE s.deleted_at IS NULL ${subW.andSql}`,
        subW.params,
      ),
      this.runQuery<DashboardCountRow>(`SELECT count(*) FILTER (WHERE LOWER(COALESCE(t.status, 'Open')) IN ${OPEN_TICKET_STATUSES_SQL})::int AS active FROM public.superadmin_support_tickets_records t WHERE t.deleted_at IS NULL ${tktW.andSql}`, tktW.params),
      this.runQuery<DashboardCountRow>(`SELECT count(*)::int AS active FROM public.user_sessions WHERE deleted_at IS NULL AND UPPER(COALESCE(status, '')) = 'ACTIVE' AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW()) ${sessW.andSql}`, sessW.params),
      this.runQuery<DashboardCountRow>(`SELECT count(*) FILTER (WHERE status = 'DEAD_LETTER')::int AS active, count(*) FILTER (WHERE status = 'PENDING')::int AS total FROM public.outbox_events`),
      this.runQuery<DashboardPgActivityRow>(`SELECT count(*)::int AS total, count(*) FILTER (WHERE state = 'active')::int AS active FROM pg_stat_activity WHERE datname = current_database()`),
      this.runQuery<DashboardBackupRow>(LATEST_BACKUP_SQL),
    ]);

    const [
      recentLibRows, recentBranchRows, loginRows, alertLoginRows, pendingBranchRows, openTicketRows,
      superadminAuditRows, auditRows, failedInvoiceRows, expiringSubRows,
      failedJobRows, accountOptionRows, branchOptionRows, planOptionRows,
    ] = await Promise.all([
      this.runQuery<DashboardRecentLibraryRow>(RECENT_LIBRARIES_SQL(libW.andSql), libW.params),
      this.runQuery<DashboardRecentBranchRow>(RECENT_BRANCHES_SQL(brW.andSql), brW.params),
      this.runQuery<DashboardLoginRow>(RECENT_LOGINS_SQL(loginW.andSql), loginW.params),
      alertLoginW ? this.runQuery<DashboardLoginRow>(RECENT_LOGINS_SQL(alertLoginW.andSql), alertLoginW.params) : Promise.resolve(null),
      this.runQuery<DashboardRecentBranchRow>(
        `SELECT b.id::text AS id, b.library_id::text AS library_id, b.name, b.city, b.capacity, b.status, b.created_at, l.name AS library_name
         FROM public.branches b INNER JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
         WHERE b.deleted_at IS NULL AND LOWER(b.status) IN ('pending', 'setup', 'draft') ${pendBrW.andSql}
         ORDER BY b.created_at DESC, b.id DESC LIMIT 10`,
        pendBrW.params,
      ),
      this.runQuery<DashboardTicketRow>(
        `SELECT t.id::text AS id, t.library_id::text AS library_id, COALESCE(NULLIF(t.tenant_name, ''), l.name) AS library_name,
                (SELECT p.name FROM public.superadmin_saas_subscriptions s JOIN public.superadmin_saas_plans p ON p.id = s.plan_id WHERE s.library_id::text = t.library_id::text AND s.deleted_at IS NULL AND p.deleted_at IS NULL ORDER BY s.created_at DESC LIMIT 1) AS current_plan,
                t.subject, t.priority, t.status, t.category, NULL::timestamptz AS sla_due_at, t.created_at, t.updated_at
         FROM public.superadmin_support_tickets_records t LEFT JOIN public.libraries l ON l.id::text = t.library_id::text AND l.deleted_at IS NULL
         WHERE t.deleted_at IS NULL AND LOWER(COALESCE(t.status, 'Open')) IN ${OPEN_TICKET_STATUSES_SQL} ${tktW.andSql}
         ORDER BY t.updated_at DESC, t.id DESC LIMIT 10`,
        tktW.params,
      ),
      this.runQuery<DashboardAuditRow>(SUPERADMIN_AUDIT_SQL(auditW.andSql), auditW.params),
      this.runQuery<DashboardAuditRow>(PLATFORM_AUDIT_SQL(auditW.andSql), auditW.params),
      this.runQuery<DashboardInvoiceAlertRow>(
        `SELECT inv.id::text AS id, COALESCE(NULLIF(BTRIM(inv.tenant), ''), l.name) AS library_name,
                ROUND(COALESCE(inv.balance_due, inv.amount, 0) * 100)::bigint AS amount_minor,
                'INR'::text AS currency, UPPER(COALESCE(inv.status, 'OVERDUE')) AS payment_status, inv.updated_at
         FROM public.superadmin_billing_invoices_records inv
         LEFT JOIN public.libraries l ON l.id::text = inv.library_id AND l.deleted_at IS NULL
         WHERE inv.deleted_at IS NULL AND UPPER(COALESCE(inv.status, '')) IN ('FAILED', 'OVERDUE', 'PAST_DUE') ${invLibAnd}
         ORDER BY inv.updated_at DESC, inv.id DESC LIMIT 5`,
        invParams,
      ),
      this.runQuery<DashboardExpiringSubRow>(
        `SELECT s.id::text AS id, l.name AS library_name, p.name AS plan_name, s.expires_at
         FROM public.superadmin_saas_subscriptions s INNER JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
         LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
         WHERE s.deleted_at IS NULL AND UPPER(s.status) IN ('ACTIVE', 'TRIAL') AND (s.starts_at IS NULL OR s.starts_at <= NOW()) AND s.expires_at IS NOT NULL AND s.expires_at <= NOW() + INTERVAL '7 days' ${expSubAnd}
         ORDER BY s.expires_at ASC, s.id ASC LIMIT 5`,
        expSubParams,
      ),
      this.runQuery<DashboardFailedJobRow>(`SELECT id::text AS id, event_type, status, attempt_count, updated_at, created_at FROM public.outbox_events WHERE status = 'DEAD_LETTER' ORDER BY updated_at DESC, id DESC LIMIT 5`),
      this.runQuery<DashboardFilterOptionRow>(`SELECT id::text AS value, name AS label FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 500`),
      this.runQuery<DashboardFilterOptionRow>(`SELECT b.id::text AS value, b.name AS label, b.library_id::text AS library_id FROM public.branches b INNER JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL WHERE b.deleted_at IS NULL ORDER BY b.name ASC, b.id ASC LIMIT 500`),
      this.runQuery<DashboardFilterOptionRow>(`SELECT id::text AS value, name AS label FROM public.superadmin_saas_plans WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 200`),
    ]);

    return {
      dbLatencyMs, libStats, branchStats, adminStats, staffStats, subStats, ticketStats, sessionStats,
      failedJobStats, pgActivity, latestBackup: latestBackup ?? null,
      recentLibRows, pendingBranchRows, recentBranchRows, openTicketRows,
      loginRows, alertLoginRows: alertLoginRows ?? loginRows, auditRows, superadminAuditRows, failedInvoiceRows, expiringSubRows, failedJobRows,
      accountOptionRows, branchOptionRows, planOptionRows,
    };
  }
}
