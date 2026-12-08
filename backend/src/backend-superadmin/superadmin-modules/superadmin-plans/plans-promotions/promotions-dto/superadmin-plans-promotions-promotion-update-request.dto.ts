// RESPONSIBILITY: Request DTO and Zod schema for updating/replacing a promotion campaign (Rule 3 & Rule 116).
// FLOW: CommandController -> superadmin-plans-promotions-promotion-update-request.dto.ts -> HttpBoundary / CommandService.

import { PromotionCreateRequestSchema, SuperadminPlansPromotionsPromotionCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-dto/superadmin-plans-promotions-promotion-create-request.dto.js';

/**
 * Runtime Zod validation schema for replacing a promotion (`PUT /api/v1/superadmin/plans/promotions/:id`).
 */
export const PromotionUpdateRequestSchema = PromotionCreateRequestSchema;

/**
 * Strongly-typed update request DTO for `PUT /api/v1/superadmin/plans/promotions/:id`.
 * Intent: Enforce full validated replacement payload paired with `If-Match` ETag revision check.
 * Edge Cases: Missing or stale `If-Match` revision results in 400/409 conflict.
 * Side Effects: None.
 * AI Notes: OpenAPI schema contract per Rule 116.
 */
export class SuperadminPlansPromotionsPromotionUpdateRequestDto extends SuperadminPlansPromotionsPromotionCreateRequestDto {}
