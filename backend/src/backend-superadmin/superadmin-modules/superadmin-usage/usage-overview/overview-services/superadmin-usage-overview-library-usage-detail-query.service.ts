// RESPONSIBILITY: Application service for usage-overview (library usage detail query): orchestrates SuperadminUsageOverviewAuthorizationService, SuperadminUsageOverviewSearchRepository, SuperadminUsageOverviewResponseMapper; owns no SQL (Rule 7).
// FLOW: SuperadminUsageOverviewQueryController -> SuperadminUsageOverviewLibraryUsageDetailQueryService -> SuperadminUsageOverviewAuthorizationService | SuperadminUsageOverviewSearchRepository | SuperadminUsageOverviewResponseMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import {
  SuperadminUsageOverviewNotFoundException,
  SuperadminUsageOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import { SuperadminUsageOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-response.mapper.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { SuperadminUsageOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-authorization.service.js';

import type { SuperadminUsageOverviewLibraryUsageDetailResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-library-usage-detail-response.dto.js';
import type { UsageOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

/**
 * superadmin-usage-overview-library-usage-detail-query.service implementation.
 */
@Injectable()
export class SuperadminUsageOverviewLibraryUsageDetailQueryService {
  constructor(
    private readonly auth: SuperadminUsageOverviewAuthorizationService,
    private readonly repository: SuperadminUsageOverviewSearchRepository,
    private readonly responseMapper: SuperadminUsageOverviewResponseMapper,
  ) {}

  async execute(
    actor: UsageOverviewActorContext,
    libraryId: string,
  ): Promise<SuperadminUsageOverviewLibraryUsageDetailResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS.DETAIL);
    if (!libraryId || libraryId.trim().length === 0) {
      throw new SuperadminUsageOverviewValidationException('USAGE.OVERVIEW.ID_REQUIRED');
    }
    const found = await this.repository.findByIdAsync(libraryId.trim());
    if (!found) {
      throw new SuperadminUsageOverviewNotFoundException(libraryId);
    }
    return this.responseMapper.toDetailResponse(found);
  }
}
