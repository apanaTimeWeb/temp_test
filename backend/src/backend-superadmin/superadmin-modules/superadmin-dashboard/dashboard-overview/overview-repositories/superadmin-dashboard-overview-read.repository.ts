// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin dashboard overview metrics and feeds.
// FLOW: SuperadminDashboardOverviewService -> SuperadminDashboardOverviewReadRepository -> PostgreSQL (libraries, branches, role_user_assignments, roles, superadmin_saas_subscriptions, user_sessions, user_login_attempts, users, audit_logs)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

export interface DashboardCountRow {
  total?: string | number;
  active?: string | number;
  suspended?: string | number;
}

export interface DashboardRecentLibraryRow {
  id: string;
  name: string;
  owner_name: string | null;
  city: string;
  status: string;
  created_at: string;
  branch_count: number;
}

export interface DashboardRecentBranchRow {
  id: string;
  name: string;
  city: string;
  capacity: number | null;
  status: string;
  created_at: string;
  library_name: string | null;
}

export interface DashboardLoginRow {
  id: string;
  email: string | null;
  display_name: string | null;
  status: string;
  created_at: string;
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

@Injectable()
export class SuperadminDashboardOverviewReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Executes isDatabaseReady operation.
   * @returns Operation result.
   */
  isDatabaseReady(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  private async safeQuery<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (!this.dataSource?.isInitialized) return [];
    try {
      return (await this.dataSource.query(sql, params)) as T[];
    } catch {
      return [];
    }
  }

  /**
   * @description Fetches aggregate counts and recent activity rows for the superadmin dashboard.
   */
  async fetchOverviewSnapshot(): Promise<{
    libStats?: DashboardCountRow;
    branchStats?: DashboardCountRow;
    adminStats?: DashboardCountRow;
    staffStats?: DashboardCountRow;
    subStats?: DashboardCountRow;
    sessionStats?: DashboardCountRow;
    recentLibRows: DashboardRecentLibraryRow[];
    recentBranchRows: DashboardRecentBranchRow[];
    loginRows: DashboardLoginRow[];
    auditRows: DashboardAuditRow[];
  }> {
    const [libStats] = await this.safeQuery<DashboardCountRow>(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active,
              count(*) FILTER (WHERE UPPER(status) = 'SUSPENDED')::int AS suspended
       FROM public.libraries WHERE deleted_at IS NULL`,
    );
    const [branchStats] = await this.safeQuery<DashboardCountRow>(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE LOWER(status) = 'active')::int AS active
       FROM public.branches WHERE deleted_at IS NULL`,
    );
    const [adminStats] = await this.safeQuery<DashboardCountRow>(
      `SELECT count(DISTINCT rua.user_id)::int AS total
       FROM public.role_user_assignments rua
       JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'admin'`,
    );
    const [staffStats] = await this.safeQuery<DashboardCountRow>(
      `SELECT count(DISTINCT rua.user_id)::int AS total
       FROM public.role_user_assignments rua
       JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'manager'`,
    );
    const [subStats] = await this.safeQuery<DashboardCountRow>(
      `SELECT count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active
       FROM public.superadmin_saas_subscriptions`,
    );
    const [sessionStats] = await this.safeQuery<DashboardCountRow>(
      `SELECT count(*) FILTER (WHERE status = 'ACTIVE')::int AS active
       FROM public.user_sessions`,
    );
    const recentLibRows = await this.safeQuery<DashboardRecentLibraryRow>(
      `SELECT l.id::text AS id, l.name, l.owner_name, l.city, l.status, l.created_at,
              (SELECT count(*)::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL) AS branch_count
       FROM public.libraries l
       WHERE l.deleted_at IS NULL
       ORDER BY l.created_at DESC
       LIMIT 10`,
    );
    const recentBranchRows = await this.safeQuery<DashboardRecentBranchRow>(
      `SELECT b.id::text AS id, b.name, b.city, b.capacity, b.status, b.created_at, l.name AS library_name
       FROM public.branches b
       LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
       WHERE b.deleted_at IS NULL
       ORDER BY b.created_at DESC
       LIMIT 10`,
    );
    const loginRows = await this.safeQuery<DashboardLoginRow>(
      `SELECT ula.id::text AS id, u.email, u.display_name, ula.status, ula.created_at
       FROM public.user_login_attempts ula
       LEFT JOIN public.users u ON u.id = ula.user_id
       ORDER BY ula.created_at DESC
       LIMIT 10`,
    );
    const auditRows = await this.safeQuery<DashboardAuditRow>(
      `SELECT id::text AS id, actor_id::text AS actor_id, actor_role, operation, outcome, ip_address, occurred_at
       FROM public.audit_logs
       ORDER BY occurred_at DESC
       LIMIT 15`,
    );
    return {
      libStats,
      branchStats,
      adminStats,
      staffStats,
      subStats,
      sessionStats,
      recentLibRows,
      recentBranchRows,
      loginRows,
      auditRows,
    };
  }
}
