// RESPONSIBILITY: Application service for features-overview (platform module state query): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository, SuperadminFeaturesOverviewResponseMapper, SuperadminFeaturesOverviewRagMapper; owns no SQL (Rule 7).
// FLOW: SuperadminFeaturesOverviewQueryController -> SuperadminFeaturesOverviewPlatformModuleStateQueryService -> SuperadminFeaturesOverviewAuthorizationService | SuperadminFeaturesOverviewSearchRepository | SuperadminFeaturesOverviewResponseMapper | SuperadminFeaturesOverviewRagMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-filter.dto.js';
import { SuperadminFeaturesOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import {
  SuperadminFeaturesOverviewRagMapper,
  type SuperadminFeaturesOverviewRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-rag.mapper.js';
import { SuperadminFeaturesOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-response.mapper.js';
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { SuperadminFeaturesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-authorization.service.js';

import type { SuperadminFeaturesOverviewPlatformModuleStateResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-platform-module-state-response.dto.js';
import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

/**
 * superadmin-features-overview-platform-module-state-query.service implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewPlatformModuleStateQueryService {
  constructor(
    private readonly auth: SuperadminFeaturesOverviewAuthorizationService,
    private readonly repository: SuperadminFeaturesOverviewSearchRepository,
    private readonly responseMapper: SuperadminFeaturesOverviewResponseMapper,
    private readonly ragMapper: SuperadminFeaturesOverviewRagMapper,
  ) {}

  async execute(
    actor: FeaturesOverviewActorContext,
    rawFilter: unknown,
  ): Promise<
    | SuperadminFeaturesOverviewPlatformModuleStateResponseDto
    | SuperadminFeaturesOverviewRagDocument
  > {
    this.auth.assertAuthorized(actor, SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.VIEW);
    const parsed = SuperadminFeaturesOverviewFilterSchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminFeaturesOverviewValidationException(parsed.error.message);
    }

    const items = await this.repository.listAsync({
      search: parsed.data.search,
      category: parsed.data.category,
    });
    const response = this.responseMapper.toStateResponse(items, await this.repository.allAsync());

    if (parsed.data.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }

  async listLibraries(actor: FeaturesOverviewActorContext) {
    this.auth.assertAuthorized(actor, SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.VIEW);
    const data = await this.repository.listTenantsAsync();
    return { success: true, data, message: 'OK' };
  }
}
