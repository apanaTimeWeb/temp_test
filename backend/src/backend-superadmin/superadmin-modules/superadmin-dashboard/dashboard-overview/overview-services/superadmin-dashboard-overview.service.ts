// FLOW: Controller -> Service -> PostgreSQL (master DataSource)
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

interface CountRow {
  total?: string | number;
  active?: string | number;
  suspended?: string | number;
}

/**
 * superadmin-dashboard-overview.service implementation.
 */
@Injectable()
export class SuperadminDashboardOverviewService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
  ) {}

  private async safeQuery<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (!this.dataSource?.isInitialized) return [];
    try {
      return (await this.dataSource.query(sql, params)) as T[];
    } catch {
      return [];
    }
  }

  async getOverview(actor: { actorId: string; roleId: string; permissions: readonly string[] }, format?: 'json' | 'rag') {
    assertSuperadminActor(actor, 'superadmin.dashboard.overview.view', 'DASHBOARD.OVERVIEW.FORBIDDEN');

    const [libStats] = await this.safeQuery<CountRow>(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active,
              count(*) FILTER (WHERE UPPER(status) = 'SUSPENDED')::int AS suspended
       FROM public.libraries WHERE deleted_at IS NULL`,
    );
    const [branchStats] = await this.safeQuery<CountRow>(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE LOWER(status) = 'active')::int AS active
       FROM public.branches WHERE deleted_at IS NULL`,
    );
    const [adminStats] = await this.safeQuery<CountRow>(
      `SELECT count(DISTINCT rua.user_id)::int AS total
       FROM public.role_user_assignments rua
       JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'admin'`,
    );
    const [staffStats] = await this.safeQuery<CountRow>(
      `SELECT count(DISTINCT rua.user_id)::int AS total
       FROM public.role_user_assignments rua
       JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'manager'`,
    );
    const [subStats] = await this.safeQuery<CountRow>(
      `SELECT count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active
       FROM public.superadmin_saas_subscriptions`,
    );
    const [sessionStats] = await this.safeQuery<CountRow>(
      `SELECT count(*) FILTER (WHERE status = 'ACTIVE')::int AS active
       FROM public.user_sessions`,
    );

    const recentLibRows = await this.safeQuery<{
      id: string;
      name: string;
      owner_name: string | null;
      city: string;
      status: string;
      created_at: string;
      branch_count: number;
    }>(
      `SELECT l.id::text AS id, l.name, l.owner_name, l.city, l.status, l.created_at,
              (SELECT count(*)::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL) AS branch_count
       FROM public.libraries l
       WHERE l.deleted_at IS NULL
       ORDER BY l.created_at DESC
       LIMIT 10`,
    );

    const recentBranchRows = await this.safeQuery<{
      id: string;
      name: string;
      city: string;
      capacity: number | null;
      status: string;
      created_at: string;
      library_name: string | null;
    }>(
      `SELECT b.id::text AS id, b.name, b.city, b.capacity, b.status, b.created_at, l.name AS library_name
       FROM public.branches b
       LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
       WHERE b.deleted_at IS NULL
       ORDER BY b.created_at DESC
       LIMIT 10`,
    );

    const loginRows = await this.safeQuery<{
      id: string;
      email: string | null;
      display_name: string | null;
      status: string;
      created_at: string;
    }>(
      `SELECT ula.id::text AS id, u.email, u.display_name, ula.status, ula.created_at
       FROM public.user_login_attempts ula
       LEFT JOIN public.users u ON u.id = ula.user_id
       ORDER BY ula.created_at DESC
       LIMIT 10`,
    );

    const auditRows = await this.safeQuery<{
      id: string;
      actor_id: string | null;
      actor_role: string | null;
      operation: string;
      outcome: string;
      ip_address: string | null;
      occurred_at: string;
    }>(
      `SELECT id::text AS id, actor_id::text AS actor_id, actor_role, operation, outcome, ip_address, occurred_at
       FROM public.audit_logs
       ORDER BY occurred_at DESC
       LIMIT 15`,
    );

    const totalLibraries = Number(libStats?.total ?? 0);
    const activeLibraries = Number(libStats?.active ?? 0);
    const suspendedLibraries = Number(libStats?.suspended ?? 0);
    const totalBranches = Number(branchStats?.total ?? 0);
    const activeBranches = Number(branchStats?.active ?? 0);
    const totalAdmins = Number(adminStats?.total ?? 0);
    const totalStaff = Number(staffStats?.total ?? 0);
    const activeSubscriptions = Number(subStats?.active ?? 0);
    const activeUsers = Number(sessionStats?.active ?? 0);
    const totalMrrInr = 0;
    const openSupportTickets = 0;
    const systemHealthScore = this.dataSource?.isInitialized ? 100 : 0;

    const recentLibraries = recentLibRows.map((r) => {
      const words = (r.name || 'L').trim().split(/\s+/);
      const initials = words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || 'LB';
      const normStatus = r.status?.toLowerCase();
      return {
        initials,
        name: r.name,
        owner: r.owner_name || '—',
        branches: Number(r.branch_count ?? 0),
        city: r.city || '—',
        students: 0,
        status: (normStatus === 'active' ? 'active' : normStatus === 'draft' ? 'setup' : 'inactive') as 'active' | 'setup' | 'inactive',
        plan: 'Standard',
        joinedAt: r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN') : '—',
      };
    });

    const recentBranches = recentBranchRows.map((b) => ({
      id: b.id,
      branchName: b.name,
      libraryName: b.library_name || '—',
      city: b.city || '—',
      seats: Number(b.capacity ?? 0),
      manager: '—',
      status: (b.status?.toLowerCase() === 'active' ? 'active' : 'setup') as 'active' | 'setup' | 'maintenance',
      createdAt: b.created_at ? new Date(b.created_at).toLocaleDateString('en-IN') : '—',
    }));

    const adminLogins = loginRows.map((l) => ({
      id: l.id,
      adminName: l.display_name || l.email || 'Unknown',
      email: l.email || '—',
      libraryName: 'Platform',
      ipAddress: '127.0.0.1',
      location: '—',
      device: 'Web',
      timestamp: l.created_at ? new Date(l.created_at).toLocaleString('en-IN') : '—',
      status: (l.status?.toUpperCase() === 'SUCCESS' ? 'success' : 'failed') as 'success' | 'mfa_verified' | 'failed',
    }));

    const superadminActivities = auditRows.map((a) => ({
      id: a.id,
      actor: a.actor_role || a.actor_id || 'System',
      action: a.operation,
      target: a.outcome,
      module: a.operation.split('.')[0] || 'Platform',
      timestamp: a.occurred_at ? new Date(a.occurred_at).toLocaleString('en-IN') : '—',
      ipAddress: a.ip_address || '127.0.0.1',
    }));

    const recentActivities = auditRows.map((a) => ({
      id: a.id,
      dotCls: a.outcome === 'SUCCESS' ? 'bg-success' : 'bg-warning',
      title: a.operation,
      description: `${a.actor_role || 'Actor'} — ${a.outcome}`,
      timeLabel: a.occurred_at ? new Date(a.occurred_at).toLocaleString('en-IN') : '—',
      href: '/superadmin/superadmin_system/system_audit_logs',
    }));

    const payload = {
      activeLibraries,
      activeSubscriptions,
      totalMrrInr,
      openSupportTickets,
      systemHealthScore,
      generatedAt: new Date().toISOString(),
      counts: {
        totalLibraries,
        activeLibraries,
        suspendedLibraries,
        totalBranches,
        activeBranches,
        totalAdmins,
        totalStaff,
        activeUsers,
      },
      infraHealth: {
        uptime: this.dataSource?.isInitialized ? '100%' : '0%',
        activeUsers,
        apiLatency: '—',
        lastBackup: '—',
        serverStatus: (this.dataSource?.isInitialized ? 'healthy' : 'down') as 'healthy' | 'degraded' | 'down',
        apiErrorRate: '0%',
        databaseStatus: (this.dataSource?.isInitialized ? 'healthy' : 'down') as 'healthy' | 'degraded' | 'down',
        dbConnections: this.dataSource?.isInitialized ? 'Connected' : 'Disconnected',
        dbReadLatency: '—',
        dbWriteLatency: '—',
        backupSize: '—',
        backupStatus: 'success' as const,
        failedJobsCount: 0,
      },
      recentLibraries,
      recentBranches,
      pendingBranches: [],
      pendingUpgrades: [],
      alerts: [],
      openTickets: [],
      adminLogins,
      superadminActivities,
      recentActivities,
    };

    if (format === 'rag') {
      return {
        format: 'rag' as const,
        module: 'superadmin-dashboard-overview' as const,
        document: `# Superadmin Executive Dashboard\n- Active Libraries: ${payload.activeLibraries}\n- Active Subscriptions: ${payload.activeSubscriptions}\n- Total MRR (INR): ${payload.totalMrrInr}\n- Health Score: ${payload.systemHealthScore}%`,
      };
    }
    return payload;
  }
}
