// RESPONSIBILITY: Maps PromotionDomainRecord into canonical API response DTOs and envelopes (Rule 28 & Rule 89).
// FLOW: Query/CommandService -> superadmin-plans-promotions-response.mapper.ts -> ResponseDto.

import type { PromotionDomainRecord } from '../promotions-types/superadmin-plans-promotions-types.ts';
import type { StandalonePaginationMeta } from '../contracts/core-contracts.stub.ts';
import type {
  SuperadminPlansPromotionsPromotionItemResponseDto,
  SuperadminPlansPromotionsPromotionListResponseDto,
} from '../promotions-dto/superadmin-plans-promotions-promotion-list-response.dto.ts';

/**
 * Maps a domain promotion record to its public HTTP response item DTO.
 * Intent: Provide complete UI-required fields (Rule 82A) without exposing internal ORM state.
 * Edge Cases: Nullable optional discount/expiry fields remain explicit nulls.
 * Side Effects: None.
 * AI Notes: Never mutates the input domain record.
 * @param domain Immutable promotion domain record.
 */
export function mapPromotionToResponseDto(
  domain: PromotionDomainRecord,
): SuperadminPlansPromotionsPromotionItemResponseDto {
  return Object.freeze({
    id: domain.id,
    code: domain.code,
    description: domain.description,
    active: domain.active,
    discountKind: domain.discountKind,
    discountAmountMinor: domain.discountAmountMinor,
    currency: domain.currency,
    discountPercent: domain.discountPercent,
    expiresAt: domain.expiresAt,
    maxUses: domain.maxUses,
    usesCount: domain.usesCount,
    status: domain.status,
    revision: domain.revision,
  });
}

/**
 * Wraps mapped promotions inside the canonical paginated `ApiResponse` envelope (Rule 28 & Rule 94).
 */
export function mapPromotionsListResponse(
  items: readonly PromotionDomainRecord[],
  meta: StandalonePaginationMeta,
  requestId: string,
  statusCode: number = 200,
): SuperadminPlansPromotionsPromotionListResponseDto {
  return Object.freeze({
    success: true as const,
    message: 'OK',
    data: Object.freeze(items.map(mapPromotionToResponseDto)),
    meta,
    requestId,
    statusCode,
  });
}
