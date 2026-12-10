// RESPONSIBILITY: Use-case service for paginated & RAG-ready pricing catalog queries (Rule 1, Rule 48, Rule 117).
// FLOW: controller/service callers -> SuperadminPlansPricingCatalogPlanListQueryService -> SuperadminPlansPricingCatalogAuthorizationService | PlanListQueryExecutor

import { Injectable } from '@nestjs/common';

import { mapPlanSnapshotToDomain } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-mappers/superadmin-plans-pricing-catalog-pricing-plan.mapper.js';
import { mapPricingCatalogListResponse } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-mappers/superadmin-plans-pricing-catalog-response.mapper.js';
import { mapPricingPlansToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-mappers/superadmin-plans-pricing-catalog-rag.mapper.js';
import { SuperadminPlansPricingCatalogAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-services/superadmin-plans-pricing-catalog-authorization.service.js';

import type { NumberedPage } from '@/core/types/pagination.types.js';
import type { PlanSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-snapshot.domain.js';
import type { SuperadminPlansPricingCatalogListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-dto/superadmin-plans-pricing-catalog-list-response.dto.js';
import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/contracts/core-contracts.stub.js';

export interface PlanListQueryExecutor {
  listPage(context: StandalonePlatformActorContext, input: unknown): Promise<NumberedPage<PlanSnapshot>>;
}

/**
 * Use-case query service for `GET /api/v1/superadmin/plans/catalog`.
 * Intent: Coordinate actor authorization, paginated reads, DTO mapping, and `?format=rag` projection.
 * Edge Cases: Returns flattened markdown when `format === 'rag'` without exposing internal metadata.
 * Side Effects: None (read-only).
 * AI Notes: Preserves CQRS Lite separation (Rule 48).
 */
@Injectable()
export class SuperadminPlansPricingCatalogPlanListQueryService {
  constructor(
    private readonly auth: SuperadminPlansPricingCatalogAuthorizationService,
    private readonly queries: PlanListQueryExecutor,
  ) {}

  /**
   * Lists pricing catalog plans in canonical JSON envelope format.
   */
  async listJson(
    context: StandalonePlatformActorContext,
    input: unknown,
  ): Promise<SuperadminPlansPricingCatalogListResponseDto> {
    this.auth.assertAuthorized(context);
    const page = await this.queries.listPage(context, input);
    const domainItems = page.items.map(mapPlanSnapshotToDomain);
    return mapPricingCatalogListResponse(domainItems, page.meta, context.requestId);
  }

  /**
   * Lists pricing catalog plans in token-optimized Markdown for `?format=rag` (Rule 117).
   */
  async listRag(context: StandalonePlatformActorContext, input: unknown): Promise<string> {
    this.auth.assertAuthorized(context);
    const page = await this.queries.listPage(context, input);
    const domainItems = page.items.map(mapPlanSnapshotToDomain);
    return mapPricingPlansToRagMarkdown(domainItems);
  }
}
