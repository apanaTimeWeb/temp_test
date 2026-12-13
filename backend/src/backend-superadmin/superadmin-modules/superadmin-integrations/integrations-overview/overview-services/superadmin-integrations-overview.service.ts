// RESPONSIBILITY: Application service for integrations-overview (integrations overview): orchestrates SuperadminIntegrationsOverviewReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationsOverviewController -> SuperadminIntegrationsOverviewService -> SuperadminIntegrationsOverviewReadRepository

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminIntegrationsOverviewInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-exceptions/superadmin-integrations-overview-exceptions.js';
import {
  SuperadminIntegrationsOverviewReadRepository,
  type IntegrationsOverviewSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.js';

export type { IntegrationsOverviewSummary };

/**
 * superadmin-integrations-overview.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsOverviewService {
  constructor(private readonly repository: SuperadminIntegrationsOverviewReadRepository) {}

  private assertRepository(): SuperadminIntegrationsOverviewReadRepository {
    if (!this.repository) {
      throw new SuperadminIntegrationsOverviewInternalException(
        'INTEGRATIONS.OVERVIEW.REPOSITORY_UNAVAILABLE',
        'Integrations overview repository is not registered.',
      );
    }
    return this.repository;
  }

  /**
   * @description Queries aggregated integration provider and delivery health from PostgreSQL.
   */
  async getSummary(actor: { actorId: string; roleId: string; permissions: readonly string[] }): Promise<IntegrationsOverviewSummary> {
    assertSuperadminActor(actor, 'superadmin.integrations.overview.view', 'INTEGRATIONS.OVERVIEW.FORBIDDEN');
    return this.assertRepository().getSummaryAsync();
  }
}
