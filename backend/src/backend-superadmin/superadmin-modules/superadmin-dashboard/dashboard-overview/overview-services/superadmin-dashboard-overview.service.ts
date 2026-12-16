// RESPONSIBILITY: Application service for dashboard-overview (dashboard overview): orchestrates SuperadminDashboardOverviewReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminDashboardOverviewController -> SuperadminDashboardOverviewService -> SuperadminDashboardOverviewReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminDashboardOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-exceptions/superadmin-dashboard-overview-exceptions.js';
import { SuperadminDashboardOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-repositories/superadmin-dashboard-overview-read.repository.js';

/**
 * superadmin-dashboard-overview.service implementation.
 */
@Injectable()
export class SuperadminDashboardOverviewService {
  constructor(
    @Optional()
    private readonly readRepository?: SuperadminDashboardOverviewReadRepository,
  ) {}

  private resolveSinceDate(timeRange?: string): Date | null {
    const now = new Date();
    switch (timeRange) {
      case 'today':
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
      case '7d':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      case 'this_month':
        return new Date(now.getFullYear(), now.getMonth(), 1);
      case 'custom':
        return null;
      case '30d':
      default:
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
  }

  /**
   * @description Executes getOverview operation.
   * @returns Promise resolving to the operation result.
   */
  async getOverview(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    format?: 'json' | 'rag',
    timeRange?: string,
  ) {
    assertSuperadminActor(actor, 'superadmin.dashboard.overview.view', 'DASHBOARD.OVERVIEW.FORBIDDEN');

    if (!this.readRepository) {
      throw new SuperadminDashboardOverviewInternalException(
        'Dashboard overview read repository is not available',
      );
    }

    const sinceDate = this.resolveSinceDate(timeRange);
    const {
      dbLatencyMs,
      libStats,
      branchStats,
      adminStats,
      staffStats,
      subStats,
      ticketStats,
      sessionStats,
      recentLibRows,
      pendingBranchRows,
      recentBranchRows,
      openTicketRows,
      loginRows,
      auditRows,
      failedInvoiceRows = [],
      expiringSubRows = [],
    } = await this.readRepository.fetchOverviewSnapshot(sinceDate);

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
    const systemHealthScore = this.readRepository?.isDatabaseReady() ? 100 : 0;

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
        students: Number(r.total_seats ?? 0),
        status: (normStatus === 'active' ? 'active' : normStatus === 'draft' ? 'setup' : 'inactive') as 'active' | 'setup' | 'inactive',
        plan: r.plan_name || 'Unassigned',
        joinedAt: r.created_at ? new Date(r.created_at).toLocaleDateString('en-IN') : '—',
      };
    });

    const recentBranches = recentBranchRows.map((b) => ({
      id: b.id,
      branchName: b.name,
      libraryName: b.library_name || '—',
      city: b.city || '—',
      seats: Number(b.capacity ?? 0),
      manager: b.manager_name || 'Unassigned',
      status: (b.status?.toLowerCase() === 'active' ? 'active' : 'setup') as 'active' | 'setup' | 'maintenance',
      createdAt: b.created_at ? new Date(b.created_at).toLocaleDateString('en-IN') : '—',
    }));

    const adminLogins = loginRows.map((l) => {
      const deviceParts = [l.device, l.browser].filter(Boolean);
      return {
        id: l.id,
        adminName: l.display_name || l.email || 'Unknown',
        email: l.email || '—',
        libraryName: l.library_name || 'Platform',
        ipAddress: l.ip_address || '—',
        location: '—',
        device: deviceParts.length > 0 ? deviceParts.join(' / ') : 'Web',
        timestamp: l.created_at ? new Date(l.created_at).toISOString() : '—',
        status: (l.status?.toUpperCase() === 'SUCCESS' ? 'success' : 'failed') as 'success' | 'mfa_verified' | 'failed',
      };
    });

    const superadminActivities = auditRows.map((a) => ({
      id: a.id,
      actor: a.actor_role || a.actor_id || 'System',
      action: a.operation,
      target: a.outcome,
      module: a.operation.split('.')[0] || 'Platform',
      timestamp: a.occurred_at ? new Date(a.occurred_at).toISOString() : '—',
      ipAddress: a.ip_address || '127.0.0.1',
    }));

    const recentActivities = auditRows.map((a) => ({
      id: a.id,
      dotCls: a.outcome === 'SUCCESS' ? 'bg-success' : 'bg-warning',
      title: a.operation,
      description: `${a.actor_role || 'Actor'} — ${a.outcome}`,
      timeLabel: a.occurred_at ? new Date(a.occurred_at).toISOString() : '—',
      href: '/superadmin/superadmin_system/system_audit_logs',
    }));

    const pendingBranches = pendingBranchRows.map((b) => ({
      id: b.id,
      libraryName: b.library_name || '—',
      libraryId: b.id,
      branchName: b.name,
      city: b.city || '—',
      seats: Number(b.capacity ?? 0),
      requestedAt: b.created_at ? new Date(b.created_at).toLocaleDateString('en-IN') : '—',
      status: 'pending' as const,
    }));

    const openTickets = openTicketRows.map((t) => {
      const rawPriority = String(t.priority ?? 'medium').toLowerCase();
      const priority = (rawPriority === 'urgent' ? 'critical' : ['high', 'medium', 'low'].includes(rawPriority) ? rawPriority : 'medium') as 'critical' | 'high' | 'medium' | 'low';
      const rawStatus = String(t.status ?? 'open').toLowerCase();
      const status = (rawStatus === 'escalated' ? 'escalated' : rawStatus === 'in-progress' ? 'investigating' : 'open') as 'open' | 'investigating' | 'escalated';
      const slaMinutesRemaining = t.sla_due_at ? Math.max(0, Math.round((new Date(t.sla_due_at).getTime() - Date.now()) / 60000)) : 0;
      return {
        id: t.id,
        ticketNumber: `TKT-${t.id.slice(0, 6).toUpperCase()}`,
        libraryName: t.library_name || 'Platform',
        subject: t.subject || 'Support Request',
        priority,
        status,
        slaMinutesRemaining,
        createdAt: t.created_at ? new Date(t.created_at).toISOString() : new Date().toISOString(),
      };
    });

    const pendingUpgrades = openTicketRows
      .filter((t) => t.category === 'Plan upgrade request')
      .map((t) => ({
        id: t.id,
        libraryName: t.library_name || 'Platform',
        libraryId: t.library_id || t.id,
        currentPlan: t.current_plan || 'Standard',
        requestedPlan: t.subject || 'Plan Upgrade',
        billingCycle: 'monthly',
        requestedAt: t.created_at ? new Date(t.created_at).toLocaleDateString('en-IN') : '—',
      }));

    const alerts = [
      ...failedInvoiceRows.map((inv) => {
        const amountMajor = Math.round(Number(inv.amount_minor ?? 0) / 100);
        return {
          id: `inv-${inv.id}`,
          type: 'payment_failure' as const,
          severity: 'critical' as const,
          title: `Payment ${inv.payment_status || 'FAILED'}: ${inv.library_name || 'Library'}`,
          description: `Invoice ${inv.id.slice(0, 8)} requires billing collection follow-up.`,
          timestamp: inv.updated_at ? new Date(inv.updated_at).toISOString() : new Date().toISOString(),
          entityName: inv.library_name || 'Library',
          amount: amountMajor > 0 ? `₹${amountMajor.toLocaleString('en-IN')}` : undefined,
          actionLabel: 'Review Billing',
          actionHref: '/superadmin/superadmin_billing/billing_invoices',
        };
      }),
      ...expiringSubRows.map((sub) => ({
        id: `sub-${sub.id}`,
        type: 'subscription_expiring' as const,
        severity: 'high' as const,
        title: `Subscription Expiring: ${sub.library_name || 'Library'}`,
        description: `${sub.plan_name || 'Subscription'} expires on ${new Date(sub.expires_at).toLocaleDateString('en-IN')}.`,
        timestamp: sub.expires_at ? new Date(sub.expires_at).toISOString() : new Date().toISOString(),
        entityName: sub.library_name || 'Library',
        actionLabel: 'View Subscription',
        actionHref: '/superadmin/superadmin_subscriptions/subscriptions_overview',
      })),
      ...loginRows
        .filter((l) => l.status?.toUpperCase() !== 'SUCCESS')
        .map((l) => ({
          id: `alert-${l.id}`,
          type: 'failed_login' as const,
          severity: 'warning' as const,
          title: `Failed login attempt: ${l.email || 'Unknown user'}`,
          description: `Authentication status ${l.status || 'FAILED'} recorded from ${l.ip_address || 'unknown IP'}.`,
          timestamp: l.created_at ? new Date(l.created_at).toISOString() : new Date().toISOString(),
          entityName: l.display_name || l.email || 'User',
          actionLabel: 'View Security',
          actionHref: '/superadmin/superadmin_security/security_overview',
        })),
    ];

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
        uptime: this.readRepository?.isDatabaseReady() ? '100%' : '0%',
        activeUsers,
        apiLatency: typeof dbLatencyMs === 'number' ? `${dbLatencyMs} ms` : '—',
        lastBackup: '—',
        serverStatus: (this.readRepository?.isDatabaseReady() ? 'healthy' : 'down') as 'healthy' | 'degraded' | 'down',
        apiErrorRate: '0%',
        databaseStatus: (this.readRepository?.isDatabaseReady() ? 'healthy' : 'down') as 'healthy' | 'degraded' | 'down',
        dbConnections: this.readRepository?.isDatabaseReady() ? 'Connected' : 'Disconnected',
        dbReadLatency: typeof dbLatencyMs === 'number' ? `${dbLatencyMs} ms` : '—',
        dbWriteLatency: '—',
        backupSize: '—',
        backupStatus: 'success' as const,
        failedJobsCount: 0,
      },
      recentLibraries,
      recentBranches,
      pendingBranches,
      pendingUpgrades,
      alerts,
      openTickets,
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
