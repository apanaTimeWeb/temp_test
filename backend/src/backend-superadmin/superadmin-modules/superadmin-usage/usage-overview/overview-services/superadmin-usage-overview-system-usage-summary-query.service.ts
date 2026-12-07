import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '../overview-constants/superadmin-usage-overview-constants.ts';
import type { SuperadminUsageOverviewSystemUsageSummaryResponseDto } from '../overview-dto/superadmin-usage-overview-system-usage-summary-response.dto.ts';
import { SuperadminUsageOverviewResponseMapper } from '../overview-mappers/superadmin-usage-overview-response.mapper.ts';
import { SuperadminUsageOverviewSearchRepository } from '../overview-repositories/superadmin-usage-overview-search.repository.ts';
import type { UsageOverviewActorContext } from '../overview-types/superadmin-usage-overview-types.ts';
import { SuperadminUsageOverviewAuthorizationService } from './superadmin-usage-overview-authorization.service.ts';

@Injectable()
export class SuperadminUsageOverviewSystemUsageSummaryQueryService {
  constructor(
    private readonly auth: SuperadminUsageOverviewAuthorizationService,
    private readonly repository: SuperadminUsageOverviewSearchRepository,
    private readonly responseMapper: SuperadminUsageOverviewResponseMapper,
  ) {}

  execute(
    actor: UsageOverviewActorContext,
  ): SuperadminUsageOverviewSystemUsageSummaryResponseDto {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS.VIEW);
    return this.responseMapper.toSummaryResponse(this.repository.all());
  }
}
