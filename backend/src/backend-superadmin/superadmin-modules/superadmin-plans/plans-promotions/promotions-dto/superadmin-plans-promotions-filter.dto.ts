// RESPONSIBILITY: Query filter DTO for paginated promotion reads (Rule 17, Rule 92, Rule 94).
// FLOW: QueryController -> superadmin-plans-promotions-filter.dto.ts -> QueryService / SearchRepository.

import { z } from 'zod';
import { SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-constants/superadmin-plans-promotions-constants.js';
import type { PromotionDiscountKind } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-types/superadmin-plans-promotions-types.js';

/**
 * Runtime Zod validation schema for `GET /api/v1/superadmin/plans/promotions` query parameters.
 */
export const PromotionFilterSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.DEFAULT_PAGE),
    limit: z.coerce.number().int().min(1).max(SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.MAX_LIMIT).default(SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.DEFAULT_LIMIT),
    search: z.string().trim().max(64).optional(),
    active: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    discountKind: z.enum(SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.DISCOUNT_KINDS).optional(),
    sortBy: z.enum(SUPERADMIN_PLANS_PROMOTIONS_CONSTANTS.ALLOWED_SORT_FIELDS).optional(),
    sortOrder: z.enum(['ASC', 'DESC']).optional(),
    format: z.enum(['json', 'rag']).optional(),
  })
  .strict();

/**
 * Strongly-typed query filter DTO for `plans-promotions`.
 * Intent: Enforce bounded pagination, allowlisted sorting, and optional `?format=rag` projection (Rule 117).
 * Edge Cases: Rejects unallowlisted sort fields or unknown query keys.
 * Side Effects: None.
 * AI Notes: Supports both paginated JSON and flattened RAG markdown projection.
 */
export class SuperadminPlansPromotionsFilterDto {
  declare page: number;
  declare limit: number;
  declare search?: string;
  declare active?: boolean;
  declare discountKind?: PromotionDiscountKind;
  declare sortBy?: 'id' | 'code' | 'expiresAt' | 'usesCount' | 'createdAt' | 'updatedAt';
  declare sortOrder?: 'ASC' | 'DESC';
  declare format?: 'json' | 'rag';
}
