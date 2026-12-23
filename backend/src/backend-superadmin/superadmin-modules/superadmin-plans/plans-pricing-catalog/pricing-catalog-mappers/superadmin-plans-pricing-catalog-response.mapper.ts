// RESPONSIBILITY: Maps PricingPlanDomainRecord into canonical API response DTOs and envelopes (Rule 28 & Rule 89).
// FLOW: SuperadminPlansPricingCatalogPlanListQueryService -> superadmin-plans-pricing-catalog-response.mapper.ts -> mapped output

import type { PricingPlanDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';
import type { StandalonePaginationMeta } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/contracts/core-contracts.stub.js';
import type {
  SuperadminPlansPricingCatalogListResponseDto,
  SuperadminPlansPricingCatalogPlanItemResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-dto/superadmin-plans-pricing-catalog-list-response.dto.js';

/**
 * Maps a domain plan record to its public HTTP response item DTO.
 * Intent: Provide complete UI-required fields (Rule 82A) without leaking internal ORM fields.
 * Edge Cases: Nullable optional limits remain explicit nulls.
 * Side Effects: None.
 * AI Notes: Never mutates the input domain record.
 * @param domain Immutable plan domain record.
 */
export function mapPricingPlanToResponseDto(
  domain: PricingPlanDomainRecord,
): SuperadminPlansPricingCatalogPlanItemResponseDto {
  return Object.freeze({
    id: domain.id,
    name: domain.name,
    currency: domain.currency,
    monthlyMinor: domain.monthlyMinor,
    halfYearlyMinor: domain.halfYearlyMinor,
    yearlyMinor: domain.yearlyMinor,
    branchLimit: domain.branchLimit,
    memberLimit: domain.memberLimit,
    adminLimit: domain.adminLimit,
    staffLimit: domain.staffLimit,
    seatLimit: domain.seatLimit,
    lockerLimit: domain.lockerLimit,
    smsCredits: domain.smsCredits,
    whatsappCredits: domain.whatsappCredits,
    storageLimitBytes: domain.storageLimitBytes,
    apiAccess: domain.apiAccess,
    exportAccess: domain.exportAccess,
    advancedReports: domain.advancedReports,
    freeTrial: domain.freeTrial,
    trialDays: domain.trialDays,
    backupPolicy: domain.backupPolicy,
    supportLevel: domain.supportLevel,
    tierType: domain.tierType,
    isPopular: domain.isPopular,
    active: domain.active,
    revision: domain.revision,
  });
}

/**
 * Wraps mapped catalog plans inside the canonical paginated `ApiResponse` envelope (Rule 28 & Rule 94).
 */
export function mapPricingCatalogListResponse(
  items: readonly PricingPlanDomainRecord[],
  meta: StandalonePaginationMeta,
  requestId: string,
  statusCode: number = 200,
): SuperadminPlansPricingCatalogListResponseDto {
  return Object.freeze({
    success: true as const,
    message: 'OK',
    data: Object.freeze(items.map(mapPricingPlanToResponseDto)),
    meta,
    requestId,
    statusCode,
  });
}
