// RESPONSIBILITY: Response DTOs for pricing catalog list and detail reads (Rule 28, Rule 82A, Rule 94).
// FLOW: ResponseMapper -> superadmin-plans-pricing-catalog-list-response.dto.ts -> QueryController JSON envelope.

import type { PlanBackupPolicy, PlanSupportLevel, PlanTierType } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';
import type { StandalonePaginationMeta } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/contracts/core-contracts.stub.js';

/**
 * Single pricing plan item returned in list/detail responses.
 * Intent: Expose all frontend-required plan quotas, pricing tiers, and revision metadata.
 * Edge Cases: Nullable limits represent unlimited or unset optional tiers.
 * Side Effects: None.
 * AI Notes: Matches `SuperadminSubscriptionPlan` + minor-unit integer amounts (Rule 109).
 */
export class SuperadminPlansPricingCatalogPlanItemResponseDto {
  declare id: string;
  declare name: string;
  declare currency: string;
  declare monthlyMinor: string;
  declare halfYearlyMinor: string | null;
  declare yearlyMinor: string | null;
  declare branchLimit: number | null;
  declare memberLimit: number | null;
  declare adminLimit: number | null;
  declare staffLimit: number | null;
  declare smsCredits: number | null;
  declare whatsappCredits: number | null;
  declare storageLimitBytes: string | null;
  declare apiAccess: boolean | null;
  declare exportAccess: boolean | null;
  declare advancedReports: boolean | null;
  declare freeTrial: boolean | null;
  declare trialDays: number | null;
  declare backupPolicy: PlanBackupPolicy | null;
  declare supportLevel: PlanSupportLevel | null;
  declare tierType: PlanTierType | null;
  declare isPopular: boolean;
  declare active: boolean;
  declare revision: number;
}

/**
 * Canonical paginated list response envelope for `GET /api/v1/superadmin/plans/catalog`.
 */
export class SuperadminPlansPricingCatalogListResponseDto {
  declare success: true;
  declare message: string;
  declare data: readonly SuperadminPlansPricingCatalogPlanItemResponseDto[];
  declare meta: StandalonePaginationMeta;
  declare requestId: string;
  declare statusCode: number;
}
