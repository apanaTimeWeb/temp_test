// RESPONSIBILITY: Application service for integrations-overview (integrations overview): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationsOverviewController -> SuperadminIntegrationsOverviewService -> domain rules only

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

/**
 * superadmin-integrations-overview.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsOverviewService {
  /**
   * @description Executes getSummary operation.
   * @returns Operation result.
   */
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
