// RESPONSIBILITY: Response DTOs for promotion list and detail reads (Rule 28, Rule 82A, Rule 94).
// FLOW: SuperadminPlansPromotionsCommandResponseDto | SuperadminPlansPromotionsPromotionListQueryService | superadmin-plans-promotions-response.mapper.ts -> SuperadminPlansPromotionsPromotionItemResponseDto

import { ApiProperty } from '@nestjs/swagger';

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
  @ApiProperty()
  declare id: string;
  @ApiProperty()
  declare code: string;
  @ApiProperty()
  declare description: string | null;
  @ApiProperty()
  declare active: boolean;
  @ApiProperty()
  declare discountKind: PromotionDiscountKind;
  @ApiProperty()
  declare discountAmountMinor: string | null;
  @ApiProperty()
  declare currency: string | null;
  @ApiProperty()
  declare discountPercent: number | null;
  @ApiProperty()
  declare expiresAt: string | null;
  @ApiProperty()
  declare maxUses: number;
  @ApiProperty()
  declare usesCount: number;
  @ApiProperty()
  declare status: PromotionCampaignStatus;
  @ApiProperty()
  declare revision: number;
}

/**
 * Canonical paginated list response envelope for `GET /api/v1/superadmin/plans/promotions`.
 */
export class SuperadminPlansPromotionsPromotionListResponseDto {
  @ApiProperty()
  declare success: true;
  @ApiProperty()
  declare message: string;
  @ApiProperty()
  declare data: readonly SuperadminPlansPromotionsPromotionItemResponseDto[];
  @ApiProperty()
  declare meta: StandalonePaginationMeta;
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare statusCode: number;
}
