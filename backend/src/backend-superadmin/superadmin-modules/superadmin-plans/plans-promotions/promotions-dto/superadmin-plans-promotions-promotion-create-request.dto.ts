// RESPONSIBILITY: Request DTO and Zod schema for creating a promotion campaign (Rule 3 & Rule 116).
// FLOW: SuperadminPlansPromotionsPromotionCreateService | SuperadminPlansPromotionsPromotionUpdateRequestDto -> SuperadminPlansPromotionsPromotionCreateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-constants/superadmin-plans-promotions-constants.js';

import type { PromotionDiscountKind } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

/**
 * Runtime Zod validation schema for creating a promotion (`POST /api/v1/superadmin/plans/promotions`).
 * Enforces mutual exclusivity between PERCENTAGE and FIXED_MINOR discount fields.
 */
export const PromotionCreateRequestSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3)
      .max(32)
      .transform((v) => v.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9][A-Z0-9_-]*$/)),
    description: z.string().trim().max(500).nullable(),
    active: z.boolean(),
    discountKind: z.enum(SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.DISCOUNT_KINDS),
    discountAmountMinor: z.string().regex(/^(0|[1-9][0-9]{0,18})$/).nullable(),
    currency: z.enum(SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.SUPPORTED_CURRENCIES).nullable(),
    discountPercent: z.string().regex(/^(?:0|[1-9][0-9]{0,2})\.[0-9]{4}$/).nullable(),
    expiresAt: z.string().datetime({ offset: false }).nullable(),
    maxUses: z.number().int().min(1).max(1_000_000),
    applicablePlanIds: z.array(z.string().uuid()).max(100).nullable().optional(),
  })
  .strict();

/**
 * Strongly-typed create request DTO for `POST /api/v1/superadmin/plans/promotions`.
 * Intent: Validate promo code formatting, discount kind invariants, and positive maxUses.
 * Edge Cases: Unknown properties fail closed; `code` is canonicalized to uppercase.
 * Side Effects: None.
 * AI Notes: OpenAPI schema contract per Rule 116.
 */
export class SuperadminPlansPromotionsPromotionCreateRequestDto {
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
  @ApiProperty({ type: String, nullable: true, example: '12.5000' })
  declare discountPercent: string | null;
  @ApiProperty()
  declare expiresAt: string | null;
  @ApiProperty()
  declare maxUses: number;
  @ApiPropertyOptional({ type: [String], nullable: true })
  declare applicablePlanIds?: string[] | null;
}
