// RESPONSIBILITY: Query filter DTO for paginated pricing catalog reads (Rule 17, Rule 92, Rule 94).
// FLOW: QueryController -> superadmin-plans-pricing-catalog-filter.dto.ts -> QueryService / SearchRepository.

import { z } from 'zod';
import { SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-constants/superadmin-plans-pricing-catalog-constants.js';
import type { PlanTierType } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';

/**
 * Runtime Zod validation schema for `GET /api/v1/superadmin/plans/catalog` query parameters.
 */
export const PlanCatalogFilterSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.DEFAULT_PAGE),
    limit: z.coerce.number().int().min(1).max(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.MAX_LIMIT).default(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.DEFAULT_LIMIT),
    search: z.string().trim().max(100).optional(),
    tierType: z.enum(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.TIER_TYPES).optional(),
    isPopular: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    active: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    sortBy: z.enum(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.ALLOWED_SORT_FIELDS).optional(),
    sortOrder: z.enum(['ASC', 'DESC']).optional(),
    format: z.enum(['json', 'rag']).optional(),
  })
  .strict();

/**
 * Strongly-typed query filter DTO for `plans-pricing-catalog`.
 * Intent: Enforce bounded pagination, allowlisted sorting, and optional `?format=rag` projection (Rule 117).
 * Edge Cases: Rejects unallowlisted sort fields or unknown query keys.
 * Side Effects: None.
 * AI Notes: Supports both paginated JSON and flattened RAG markdown projection.
 */
export class SuperadminPlansPricingCatalogFilterDto {
  declare page: number;
  declare limit: number;
  declare search?: string;
  declare tierType?: PlanTierType;
  declare isPopular?: boolean;
  declare active?: boolean;
  declare sortBy?: 'id' | 'name' | 'monthlyMinor' | 'tierType' | 'createdAt' | 'updatedAt';
  declare sortOrder?: 'ASC' | 'DESC';
  declare format?: 'json' | 'rag';
}
