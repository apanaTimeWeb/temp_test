// RESPONSIBILITY: Response DTOs for promotion list and detail reads (Rule 28, Rule 82A, Rule 94).
// FLOW: ResponseMapper -> superadmin-plans-promotions-promotion-list-response.dto.ts -> QueryController JSON envelope.

import type { PromotionCampaignStatus, PromotionDiscountKind } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';
import type { StandalonePaginationMeta } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/contracts/core-contracts.stub.js';

/**
 * Single promotion campaign item returned in list/detail responses.
 * Intent: Expose all frontend-required promo attributes (`code`, `discountKind`, `usesCount`, `maxUses`, derived `status`).
 * Edge Cases: `expiresAt` is ISO-8601 UTC string or null when campaign does not expire.
 * Side Effects: None.
 * AI Notes: Matches `SuperadminBillingPromoSample` + minor-unit integer discount amounts (Rule 109).
 */
export class SuperadminPlansPromotionsPromotionItemResponseDto {
  declare id: string;
  declare code: string;
  declare description: string | null;
  declare active: boolean;
  declare discountKind: PromotionDiscountKind;
  declare discountAmountMinor: string | null;
  declare currency: string | null;
  declare discountPercent: number | null;
  declare expiresAt: string | null;
  declare maxUses: number;
  declare usesCount: number;
  declare status: PromotionCampaignStatus;
  declare revision: number;
}

/**
 * Canonical paginated list response envelope for `GET /api/v1/superadmin/plans/promotions`.
 */
export class SuperadminPlansPromotionsPromotionListResponseDto {
  declare success: true;
  declare message: string;
  declare data: readonly SuperadminPlansPromotionsPromotionItemResponseDto[];
  declare meta: StandalonePaginationMeta;
  declare requestId: string;
  declare statusCode: number;
}
