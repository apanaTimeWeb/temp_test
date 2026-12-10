// RESPONSIBILITY: Superadmin application service for superadmin-usage-overview-system-usage-summary-query.service.
// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import type { SuperadminUsageOverviewSystemUsageSummaryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-system-usage-summary-response.dto.js';
import { SuperadminUsageOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-response.mapper.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import type { UsageOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';
import { SuperadminUsageOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-authorization.service.js';

/**
 * superadmin-usage-overview-system-usage-summary-query.service implementation.
 */
@Injectable()
export class SuperadminUsageOverviewSystemUsageSummaryQueryService {
  constructor(
    private readonly auth: SuperadminUsageOverviewAuthorizationService,
    private readonly repository: SuperadminUsageOverviewSearchRepository,
    private readonly responseMapper: SuperadminUsageOverviewResponseMapper,
  ) {}

  async execute(
    actor: UsageOverviewActorContext,
  ): Promise<SuperadminUsageOverviewSystemUsageSummaryResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS.VIEW);
    return this.responseMapper.toSummaryResponse(await this.repository.allAsync());
  }
}
