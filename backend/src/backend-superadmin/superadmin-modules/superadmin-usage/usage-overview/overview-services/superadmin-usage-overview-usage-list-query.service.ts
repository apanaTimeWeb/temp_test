// RESPONSIBILITY: Application service for usage-overview (usage list query): orchestrates SuperadminUsageOverviewAuthorizationService, SuperadminUsageOverviewSearchRepository, SuperadminUsageOverviewResponseMapper, SuperadminUsageOverviewRagMapper; owns no SQL (Rule 7).
// FLOW: SuperadminUsageOverviewQueryController -> SuperadminUsageOverviewUsageListQueryService -> SuperadminUsageOverviewAuthorizationService | SuperadminUsageOverviewSearchRepository | SuperadminUsageOverviewResponseMapper | SuperadminUsageOverviewRagMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import { SuperadminUsageOverviewFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-filter.dto.js';
import { SuperadminUsageOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-exceptions/superadmin-usage-overview-exceptions.js';
import {
  SuperadminUsageOverviewRagMapper,
  type SuperadminUsageOverviewRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-rag.mapper.js';
import { SuperadminUsageOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-response.mapper.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { SuperadminUsageOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-authorization.service.js';

import type { SuperadminUsageOverviewUsageListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-usage-list-response.dto.js';
import type { UsageOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

/**
 * superadmin-usage-overview-usage-list-query.service implementation.
 */
@Injectable()
export class SuperadminUsageOverviewUsageListQueryService {
  constructor(
    private readonly auth: SuperadminUsageOverviewAuthorizationService,
    private readonly repository: SuperadminUsageOverviewSearchRepository,
    private readonly responseMapper: SuperadminUsageOverviewResponseMapper,
    private readonly ragMapper: SuperadminUsageOverviewRagMapper,
  ) {}

  async execute(
    actor: UsageOverviewActorContext,
    rawFilter: unknown,
  ): Promise<
    SuperadminUsageOverviewUsageListResponseDto | SuperadminUsageOverviewRagDocument
  > {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS.VIEW);
    const parsed = SuperadminUsageOverviewFilterSchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminUsageOverviewValidationException(parsed.error.message);
    }

    const pageResult = await this.repository.listAsync({
      search: parsed.data.search,
      overagePolicy: parsed.data.overagePolicy,
      hasPendingRequest: parsed.data.hasPendingRequest,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });

    const response = this.responseMapper.toListResponse({
      items: pageResult.items,
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      allItemsForSummary: await this.repository.allAsync(),
    });

    if (parsed.data.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }
}
