import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '../overview-constants/superadmin-usage-overview-constants.ts';
import type { SuperadminUsageOverviewLibraryUsageDetailResponseDto } from '../overview-dto/superadmin-usage-overview-library-usage-detail-response.dto.ts';
import {
  SuperadminUsageOverviewNotFoundException,
  SuperadminUsageOverviewValidationException,
} from '../overview-exceptions/superadmin-usage-overview-exceptions.ts';
import { SuperadminUsageOverviewResponseMapper } from '../overview-mappers/superadmin-usage-overview-response.mapper.ts';
import { SuperadminUsageOverviewSearchRepository } from '../overview-repositories/superadmin-usage-overview-search.repository.ts';
import type { UsageOverviewActorContext } from '../overview-types/superadmin-usage-overview-types.ts';
import { SuperadminUsageOverviewAuthorizationService } from './superadmin-usage-overview-authorization.service.ts';

@Injectable()
export class SuperadminUsageOverviewLibraryUsageDetailQueryService {
  constructor(
    private readonly auth: SuperadminUsageOverviewAuthorizationService,
    private readonly repository: SuperadminUsageOverviewSearchRepository,
    private readonly responseMapper: SuperadminUsageOverviewResponseMapper,
  ) {}

  execute(
    actor: UsageOverviewActorContext,
    libraryId: string,
  ): SuperadminUsageOverviewLibraryUsageDetailResponseDto {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS.DETAIL);
    if (!libraryId || libraryId.trim().length === 0) {
      throw new SuperadminUsageOverviewValidationException('USAGE.OVERVIEW.ID_REQUIRED');
    }
    const found = this.repository.findById(libraryId.trim());
    if (!found) {
      throw new SuperadminUsageOverviewNotFoundException(libraryId);
    }
    return this.responseMapper.toDetailResponse(found);
  }
}
