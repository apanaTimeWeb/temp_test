// RESPONSIBILITY: Command response DTO for pricing plan create/update mutations (Rule 28 & Rule 116).
// FLOW: CommandController -> superadmin-plans-pricing-catalog-command-response.dto.ts -> Canonical ApiSuccess envelope.

import type { SuperadminPlansPricingCatalogPlanItemResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-dto/superadmin-plans-pricing-catalog-list-response.dto.js';

/**
 * Canonical command response envelope for `POST` and `PUT` on `/api/v1/superadmin/plans/catalog`.
 * Intent: Guarantee stable `ApiResponse<T>` envelope with `requestId` and incremented `revision`.
 * Edge Cases: Replayed idempotent requests preserve the original `requestId` and `statusCode`.
 * Side Effects: None.
 * AI Notes: Paired with `ETag` and `X-Cache` response headers at HTTP boundary.
 */
export class SuperadminPlansPricingCatalogCommandResponseDto {
  declare success: true;
  declare message: string;
  declare data: SuperadminPlansPricingCatalogPlanItemResponseDto;
  declare requestId: string;
  declare statusCode: number;
}
