// RESPONSIBILITY: Superadmin application service for superadmin-integrations-overview.service.
// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-integrations-overview.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsOverviewService {
  getSummary(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.integrations.overview.view', 'INTEGRATIONS.OVERVIEW.FORBIDDEN');
    return {
      totalProviders: 6,
      healthyProviders: 5,
      degradedProviders: 1,
      totalWebhookDeliveries24h: 1420,
      generatedAt: new Date().toISOString(),
    };
  }
}
