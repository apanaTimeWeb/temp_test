import { Injectable } from '@nestjs/common';
import { SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS } from '../overview-constants/superadmin-features-overview-constants.ts';
import { SuperadminFeaturesOverviewFilterSchema } from '../overview-dto/superadmin-features-overview-filter.dto.ts';
import type { SuperadminFeaturesOverviewPlatformModuleStateResponseDto } from '../overview-dto/superadmin-features-overview-platform-module-state-response.dto.ts';
import { SuperadminFeaturesOverviewValidationException } from '../overview-exceptions/superadmin-features-overview-exceptions.ts';
import {
  SuperadminFeaturesOverviewRagMapper,
  type SuperadminFeaturesOverviewRagDocument,
} from '../overview-mappers/superadmin-features-overview-rag.mapper.ts';
import { SuperadminFeaturesOverviewResponseMapper } from '../overview-mappers/superadmin-features-overview-response.mapper.ts';
import { SuperadminFeaturesOverviewSearchRepository } from '../overview-repositories/superadmin-features-overview-search.repository.ts';
import type { FeaturesOverviewActorContext } from '../overview-types/superadmin-features-overview-types.ts';
import { SuperadminFeaturesOverviewAuthorizationService } from './superadmin-features-overview-authorization.service.ts';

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

    const items = this.repository.list({
      search: parsed.data.search,
      category: parsed.data.category,
    });
    const response = this.responseMapper.toStateResponse(items, this.repository.all());

    if (parsed.data.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }
}
