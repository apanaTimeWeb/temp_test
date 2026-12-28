// RESPONSIBILITY: Application service for dashboard-overview: orchestrates ReadRepository and pure mappers; owns no SQL (Rule 7, <= 300L).
// FLOW: SuperadminDashboardOverviewController -> SuperadminDashboardOverviewService -> ReadRepository / sections.mapper

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminDashboardOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview-exceptions.js';
import { buildOperationalAlerts } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview-alerts.mapper.js';
import {
  resolveDashboardFilterCriteria,
  type RawDashboardFilterInput,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview-filters.helper.js';
import {
  buildInfraHealth,
  buildPendingUpgrades,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview-sections.mapper.js';
import {
  toIsoDateOnly,
  toIsoTimestamp,
} from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-mappers/superadmin-dashboard-overview.mapper.js';
import { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository.js';

@Injectable()
export class SuperadminDashboardOverviewService {
  constructor(
    @Optional()
    private readonly readRepository?: SuperadminDashboardOverviewReadRepository,
  ) {}

  /** Computes truthful platform overview payload or PII-free RAG summary. */
  async getOverview(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    format?: 'json' | 'rag',
    timeRangeOrFilter?: string | RawDashboardFilterInput,
  ) {
    assertSuperadminActor(actor, 'superadmin.dashboard.overview.view', 'DASHBOARD.OVERVIEW.FORBIDDEN');
    if (!this.readRepository) {
      throw new SuperadminDashboardOverviewInternalException('Dashboard overview read repository is not available');
    }

    const criteria = resolveDashboardFilterCriteria(
      typeof timeRangeOrFilter === 'string' ? { timeRange: timeRangeOrFilter } : timeRangeOrFilter,
    );
    const snapshot = await this.readRepository.fetchOverviewSnapshot(criteria);
    const {
      dbLatencyMs, libStats, branchStats, adminStats, staffStats, subStats, ticketStats,
      sessionStats, failedJobStats, pgActivity, latestBackup, recentLibRows, pendingBranchRows,
      recentBranchRows, openTicketRows, loginRows, alertLoginRows = loginRows, auditRows,
      superadminAuditRows = [], failedInvoiceRows = [], expiringSubRows = [], failedJobRows = [],
      accountOptionRows = [], branchOptionRows = [], planOptionRows = [],
    } = snapshot;

    const totalLibraries = Number(libStats?.total ?? 0);
    const activeLibraries = Number(libStats?.active ?? 0);
    const suspendedLibraries = Number(libStats?.suspended ?? 0);
    const totalBranches = Number(branchStats?.total ?? 0);
    const activeBranches = Number(branchStats?.active ?? 0);
    const totalAdmins = Number(adminStats?.total ?? 0);
    const totalStaff = Number(staffStats?.total ?? 0);
    const activeSubscriptions = Number(subStats?.active ?? 0);
    const activeUsers = Number(sessionStats?.active ?? 0);
    const totalMrrInr = Number(subStats?.mrr_inr ?? 0);
    const openSupportTickets = Number(ticketStats?.active ?? 0);
    const failedJobsCount = Number(failedJobStats?.active ?? failedJobRows.length);
    const pendingJobsCount = Number(failedJobStats?.total ?? 0);

    const { systemHealthScore, infraHealth } = buildInfraHealth({
      dbReady: this.readRepository.isDatabaseReady(),
      dbLatencyMs, activeUsers, failedJobsCount, pendingJobsCount, pgActivity, latestBackup,
    });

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
        students: Number(r.student_count ?? 0),
        configuredSeats: Number(r.configured_seats ?? 0),
        totalCapacity: Number(r.total_seats ?? 0),
        status: (normStatus === 'active' ? 'active' : normStatus === 'draft' ? 'setup' : 'inactive') as 'active' | 'setup' | 'inactive',
        plan: r.plan_name || 'Unassigned',
        joinedAt: toIsoDateOnly(r.created_at) || '—',
      };
    });

    const recentBranches = recentBranchRows.map((b) => ({
      id: b.id,
      branchName: b.name,
      libraryName: b.library_name || '—',
      city: b.city || '—',
      seats: Number(b.capacity ?? 0),
      configuredSeats: Number(b.configured_seats ?? 0),
      manager: b.manager_name || 'Unassigned',
      managerScope: (b.manager_scope === 'branch' || b.manager_scope === 'library' ? b.manager_scope : null),
      status: (b.status?.toLowerCase() === 'active' ? 'active' : 'setup') as 'active' | 'setup' | 'maintenance',
      createdAt: toIsoDateOnly(b.created_at) || '—',
    }));

    const adminLogins = loginRows.map((l) => {
      const deviceParts = [l.device, l.browser].filter(Boolean);
      return {
        id: l.id,
        adminName: l.display_name || l.email || 'Unknown',
        email: l.email || '—',
        role: l.role_name ? l.role_name.toUpperCase() : 'UNKNOWN',
        libraryName: l.library_name || 'Platform',
        ipAddress: l.ip_address || '—',
        location: l.location?.trim() || '—',
        device: deviceParts.length > 0 ? deviceParts.join(' / ') : 'Web',
        timestamp: toIsoTimestamp(l.created_at),
        status: (l.status?.toUpperCase() === 'SUCCESS' ? 'success' : 'failed') as 'success' | 'mfa_verified' | 'failed',
      };
    });

    const superadminActivities = superadminAuditRows.map((a) => ({
      id: a.id,
      actor: a.actor_role || a.actor_id || 'SUPERADMIN',
      action: a.operation,
      target: a.outcome,
      module: a.operation.split('.')[0] || 'PLATFORM',
      timestamp: toIsoTimestamp(a.occurred_at),
      ipAddress: a.ip_address || '',
    }));

    const recentActivities = auditRows.map((a) => ({
      id: a.id,
      dotCls: a.outcome === 'SUCCESS' ? 'bg-success' : 'bg-warning',
      title: a.operation,
      description: `${a.actor_role || 'Actor'} — ${a.outcome}`,
      timeLabel: toIsoTimestamp(a.occurred_at),
      href: '/superadmin/superadmin_security/security_audit_logs',
    }));

    const pendingBranches = pendingBranchRows.map((b) => ({
      id: b.id,
      libraryName: b.library_name || '—',
      libraryId: b.library_id || b.id,
      branchName: b.name,
      city: b.city || '—',
      seats: Number(b.capacity ?? 0),
      requestedAt: toIsoDateOnly(b.created_at) || '—',
      status: 'pending' as const,
    }));

    const openTickets = openTicketRows.map((t) => {
      const rawPriority = String(t.priority ?? 'medium').toLowerCase();
      const priority = (rawPriority === 'urgent' || rawPriority === 'critical' ? 'critical' : ['high', 'medium', 'low'].includes(rawPriority) ? rawPriority : 'medium') as 'critical' | 'high' | 'medium' | 'low';
      const rawStatus = String(t.status ?? 'open').toLowerCase();
      const status = (rawStatus === 'escalated' ? 'escalated' : rawStatus === 'in-progress' || rawStatus === 'in progress' ? 'investigating' : 'open') as 'open' | 'investigating' | 'escalated';
      const slaMinutesRemaining = t.sla_due_at ? Math.max(0, Math.round((new Date(t.sla_due_at).getTime() - Date.now()) / 60000)) : 0;
      return {
        id: t.id,
        ticketNumber: `TKT-${t.id.slice(0, 6).toUpperCase()}`,
        libraryName: t.library_name || 'Platform',
        subject: t.subject || 'Support Request',
        priority,
        status,
        slaMinutesRemaining,
        createdAt: toIsoTimestamp(t.created_at),
      };
    });

    const pendingUpgrades = buildPendingUpgrades(openTicketRows);
    const alerts = buildOperationalAlerts({ failedInvoiceRows, expiringSubRows, failedJobRows, loginRows: alertLoginRows });

    const payload = {
      activeLibraries, activeSubscriptions, totalMrrInr, openSupportTickets, systemHealthScore,
      generatedAt: new Date().toISOString(),
      counts: { totalLibraries, activeLibraries, suspendedLibraries, totalBranches, activeBranches, totalAdmins, totalStaff, activeUsers },
      filterOptions: {
        accounts: accountOptionRows.map((a) => ({ value: a.value, label: a.label })),
        branches: branchOptionRows.map((b) => ({ value: b.value, label: b.label, libraryId: b.library_id ?? null })),
        plans: planOptionRows.map((p) => ({ value: p.value, label: p.label })),
      },
      infraHealth, recentLibraries, recentBranches, pendingBranches, pendingUpgrades,
      alerts, openTickets, adminLogins, superadminActivities, recentActivities,
    };

    if (format === 'rag') {
      return {
        format: 'rag' as const,
        module: 'superadmin-dashboard-overview' as const,
        document: `# Superadmin Executive Dashboard\n- Active Libraries: ${payload.activeLibraries}\n- Active Subscriptions: ${payload.activeSubscriptions}\n- Total MRR (INR): ${payload.totalMrrInr}\n- Dead-Letter Jobs: ${failedJobsCount}\n- Health Score: ${payload.systemHealthScore}%`,
      };
    }
    return payload;
  }
}
