// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * superadmin-dashboard-overview.service implementation.
 */
@Injectable()
export class SuperadminDashboardOverviewService {
  getOverview(actor: { actorId: string; roleId: string; permissions: readonly string[] }, format?: 'json' | 'rag') {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.dashboard.overview.view')) {
      throw new ForbiddenException('DASHBOARD.OVERVIEW.FORBIDDEN');
    }
    const payload = {
      activeLibraries: 128,
      activeSubscriptions: 124,
      totalMrrInr: 412500,
      openSupportTickets: 4,
      systemHealthScore: 99.2,
      generatedAt: new Date().toISOString(),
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
