// RESPONSIBILITY: Use-case service for paginated & RAG-ready promotion queries (Rule 1, Rule 48, Rule 117).
// FLOW: QueryController/HttpBoundary -> superadmin-plans-promotions-promotion-list-query.service.ts -> QueryActivationService + Mappers.

import { Injectable } from '@nestjs/common';
import type { NumberedPage } from '../../../../../core/types/pagination.types.ts';
import type { PromotionSnapshot } from '../promotions-domain/superadmin-plans-promotions-snapshot.domain.ts';
import { mapPromotionSnapshotToDomain } from '../promotions-mappers/superadmin-plans-promotions-promotion.mapper.ts';
import { mapPromotionsListResponse } from '../promotions-mappers/superadmin-plans-promotions-response.mapper.ts';
import { mapPromotionsToRagMarkdown } from '../promotions-mappers/superadmin-plans-promotions-rag.mapper.ts';
import type { SuperadminPlansPromotionsPromotionListResponseDto } from '../promotions-dto/superadmin-plans-promotions-promotion-list-response.dto.ts';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { SuperadminPlansPromotionsAuthorizationService } from './superadmin-plans-promotions-authorization.service.ts';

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
