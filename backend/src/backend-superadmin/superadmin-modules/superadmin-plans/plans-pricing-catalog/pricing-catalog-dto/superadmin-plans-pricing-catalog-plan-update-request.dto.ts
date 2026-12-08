// RESPONSIBILITY: Request DTO and Zod schema for updating/replacing a SaaS pricing catalog plan (Rule 3 & Rule 116).
// FLOW: CommandController -> superadmin-plans-pricing-catalog-plan-update-request.dto.ts -> HttpBoundary / CommandService.

import { PlanCreateRequestSchema, SuperadminPlansPricingCatalogPlanCreateRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-dto/superadmin-plans-pricing-catalog-plan-create-request.dto.js';

/**
 * Runtime Zod validation schema for replacing a pricing plan (`PUT /api/v1/superadmin/plans/catalog/:id`).
 */
export const PlanUpdateRequestSchema = PlanCreateRequestSchema;

/**
 * Strongly-typed update request DTO for `PUT /api/v1/superadmin/plans/catalog/:id`.
 * Intent: Enforce full validated replacement payload paired with `If-Match` ETag revision check.
 * Edge Cases: Missing or stale `If-Match` revision results in 400/409 conflict.
 * Side Effects: None.
 * AI Notes: OpenAPI schema contract per Rule 116.
 */
export class SuperadminPlansPricingCatalogPlanUpdateRequestDto extends SuperadminPlansPricingCatalogPlanCreateRequestDto {}
