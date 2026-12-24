// RESPONSIBILITY: Application service for features-overview (platform module state query): loads once from repository, filters in memory, and maps response/RAG (Rule 7).
// FLOW: QueryController -> PlatformModuleStateQueryService -> SearchRepository -> ResponseMapper | RagMapper

import { Injectable } from '@nestjs/common';

import {
  listAllCanonicalCatalogDefaults,
  SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewFilterSchema } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-filter.dto.js';
import { SuperadminFeaturesOverviewValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import {
  SuperadminFeaturesOverviewRagMapper,
  type SuperadminFeaturesOverviewRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-rag.mapper.js';
import { SuperadminFeaturesOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-response.mapper.js';
import { filterOverviewRows, formatFeaturesZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-helpers.js';
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { SuperadminFeaturesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-authorization.service.js';

import type { SuperadminFeaturesOverviewPlatformModuleStateResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-platform-module-state-response.dto.js';
import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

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
  ): Promise<SuperadminFeaturesOverviewPlatformModuleStateResponseDto | SuperadminFeaturesOverviewRagDocument> {
    this.auth.assertAuthorized(actor, SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.VIEW);
    const parsed = SuperadminFeaturesOverviewFilterSchema.safeParse(rawFilter ?? {});
    if (!parsed.success) {
      throw new SuperadminFeaturesOverviewValidationException(formatFeaturesZodIssues(parsed.error));
    }

    const persistedRows = await this.repository.allAsync();
    const allRows = parsed.data.includeCatalog
      ? (() => {
          const byId = new Map(persistedRows.map((row) => [row.moduleId, row]));
          const merged = listAllCanonicalCatalogDefaults().map((def) => byId.get(def.moduleId) ?? def);
          for (const row of persistedRows) {
            if (!merged.some((m) => m.moduleId === row.moduleId)) merged.push(row);
          }
          return merged;
        })()
      : persistedRows;
    const filtered = filterOverviewRows(allRows, {
      search: parsed.data.search,
      category: parsed.data.category,
      portalScope: parsed.data.portalScope,
    });
    const response = this.responseMapper.toStateResponse(filtered, allRows);
    return parsed.data.format === 'rag' ? this.ragMapper.toRagDocument(response) : response;
  }

  async listLibraries(actor: FeaturesOverviewActorContext) {
    this.auth.assertAuthorized(actor, SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.VIEW);
    return this.repository.listTenantsAsync();
  }
}
