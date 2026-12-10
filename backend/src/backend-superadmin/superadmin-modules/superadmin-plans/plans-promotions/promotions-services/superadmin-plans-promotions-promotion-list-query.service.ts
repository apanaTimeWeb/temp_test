// RESPONSIBILITY: Use-case service for paginated & RAG-ready promotion queries (Rule 1, Rule 48, Rule 117).
// FLOW: controller/service callers -> SuperadminPlansPromotionsPromotionListQueryService -> SuperadminPlansPromotionsAuthorizationService | PromotionListQueryExecutor

import { Injectable } from '@nestjs/common';

import { mapPromotionSnapshotToDomain } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-mappers/superadmin-plans-promotions-promotion.mapper.js';
import { mapPromotionsListResponse } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-mappers/superadmin-plans-promotions-response.mapper.js';
import { mapPromotionsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-mappers/superadmin-plans-promotions-rag.mapper.js';
import { SuperadminPlansPromotionsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-authorization.service.js';

import type { NumberedPage } from '@/core/types/pagination.types.js';
import type { PromotionSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';
import type { SuperadminPlansPromotionsPromotionListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-dto/superadmin-plans-promotions-promotion-list-response.dto.js';
import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/contracts/core-contracts.stub.js';

export interface PromotionListQueryExecutor {
  listPage(context: StandalonePlatformActorContext, input: unknown): Promise<NumberedPage<PromotionSnapshot>>;
}

/**
 * Use-case query service for `GET /api/v1/superadmin/plans/promotions`.
 * Intent: Coordinate actor authorization, paginated reads, DTO mapping, and `?format=rag` projection.
 * Edge Cases: Derives campaign `status` (`Active` | `Expired`) deterministically during domain mapping.
 * Side Effects: None (read-only).
 * AI Notes: Preserves CQRS Lite separation (Rule 48).
 */
@Injectable()
export class SuperadminPlansPromotionsPromotionListQueryService {
  constructor(
    private readonly auth: SuperadminPlansPromotionsAuthorizationService,
    private readonly queries: PromotionListQueryExecutor,
  ) {}

  /**
   * Lists promotion campaigns in canonical JSON envelope format.
   */
  async listJson(
    context: StandalonePlatformActorContext,
    input: unknown,
  ): Promise<SuperadminPlansPromotionsPromotionListResponseDto> {
    this.auth.assertAuthorized(context);
    const page = await this.queries.listPage(context, input);
    const domainItems = page.items.map((item) => mapPromotionSnapshotToDomain(item));
    return mapPromotionsListResponse(domainItems, page.meta, context.requestId);
  }

  /**
   * Lists promotion campaigns in token-optimized Markdown for `?format=rag` (Rule 117).
   */
  async listRag(context: StandalonePlatformActorContext, input: unknown): Promise<string> {
    this.auth.assertAuthorized(context);
    const page = await this.queries.listPage(context, input);
    const domainItems = page.items.map((item) => mapPromotionSnapshotToDomain(item));
    return mapPromotionsToRagMarkdown(domainItems);
  }
}
