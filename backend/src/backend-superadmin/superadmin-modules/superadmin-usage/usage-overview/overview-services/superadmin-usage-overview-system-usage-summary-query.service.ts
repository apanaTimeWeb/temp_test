// RESPONSIBILITY: Application service for usage-overview (system usage summary query).
// FLOW: SuperadminUsageOverviewQueryController -> SuperadminUsageOverviewSystemUsageSummaryQueryService -> UsageOverviewRepositoryPort

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import { SuperadminUsageOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-response.mapper.js';
import { SuperadminUsageOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-authorization.service.js';

import type { SuperadminUsageOverviewSystemUsageSummaryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-system-usage-summary-response.dto.js';
import type {
  UsageOverviewActorContext,
  UsageOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

@Injectable()
export class SuperadminUsageOverviewSystemUsageSummaryQueryService {
  constructor(
    private readonly auth: SuperadminUsageOverviewAuthorizationService,
    private readonly repository: UsageOverviewRepositoryPort,
    private readonly responseMapper: SuperadminUsageOverviewResponseMapper,
  ) {}

  async execute(
    actor: UsageOverviewActorContext,
  ): Promise<SuperadminUsageOverviewSystemUsageSummaryResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS.VIEW);
    return this.responseMapper.toSummaryResponse(await this.repository.allAsync());
  }
}
