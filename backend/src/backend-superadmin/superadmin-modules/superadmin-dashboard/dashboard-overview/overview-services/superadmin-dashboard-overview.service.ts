// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-dashboard-overview.service implementation.
 */
@Injectable()
export class SuperadminDashboardOverviewService {
  getOverview(actor: { actorId: string; roleId: string; permissions: readonly string[] }, format?: 'json' | 'rag') {
    assertSuperadminActor(actor, 'superadmin.dashboard.overview.view', 'DASHBOARD.OVERVIEW.FORBIDDEN');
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
