import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS } from '../overview-constants/superadmin-usage-overview-constants.ts';
import { SuperadminUsageOverviewFilterSchema } from '../overview-dto/superadmin-usage-overview-filter.dto.ts';
import type { SuperadminUsageOverviewUsageListResponseDto } from '../overview-dto/superadmin-usage-overview-usage-list-response.dto.ts';
import { SuperadminUsageOverviewValidationException } from '../overview-exceptions/superadmin-usage-overview-exceptions.ts';
import {
  SuperadminUsageOverviewRagMapper,
  type SuperadminUsageOverviewRagDocument,
} from '../overview-mappers/superadmin-usage-overview-rag.mapper.ts';
import { SuperadminUsageOverviewResponseMapper } from '../overview-mappers/superadmin-usage-overview-response.mapper.ts';
import { SuperadminUsageOverviewSearchRepository } from '../overview-repositories/superadmin-usage-overview-search.repository.ts';
import type { UsageOverviewActorContext } from '../overview-types/superadmin-usage-overview-types.ts';
import { SuperadminUsageOverviewAuthorizationService } from './superadmin-usage-overview-authorization.service.ts';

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

    const pageResult = this.repository.list({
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
      allItemsForSummary: this.repository.all(),
    });

    if (parsed.data.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }
}
