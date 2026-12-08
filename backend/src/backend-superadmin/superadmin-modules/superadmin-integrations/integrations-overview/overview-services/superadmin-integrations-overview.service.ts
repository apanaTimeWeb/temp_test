// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

/**
 * superadmin-integrations-overview.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsOverviewService {
  getSummary(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.integrations.overview.view')) {
      throw new ForbiddenException('INTEGRATIONS.OVERVIEW.FORBIDDEN');
    }
    return {
      totalProviders: 6,
      healthyProviders: 5,
      degradedProviders: 1,
      totalWebhookDeliveries24h: 1420,
      generatedAt: new Date().toISOString(),
    };
  }
}
