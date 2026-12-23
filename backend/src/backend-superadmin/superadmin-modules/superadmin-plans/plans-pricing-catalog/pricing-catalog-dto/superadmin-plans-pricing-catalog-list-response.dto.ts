// RESPONSIBILITY: Response DTOs for pricing catalog list and detail reads (Rule 28, Rule 82A, Rule 94).
// FLOW: SuperadminPlansPricingCatalogCommandResponseDto | SuperadminPlansPricingCatalogPlanListQueryService | superadmin-plans-pricing-catalog-response.mapper.ts -> SuperadminPlansPricingCatalogPlanItemResponseDto

import { ApiProperty } from '@nestjs/swagger';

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
  @ApiProperty()
  declare id: string;
  @ApiProperty()
  declare name: string;
  @ApiProperty()
  declare currency: string;
  @ApiProperty()
  declare monthlyMinor: string;
  @ApiProperty()
  declare halfYearlyMinor: string | null;
  @ApiProperty()
  declare yearlyMinor: string | null;
  @ApiProperty()
  declare branchLimit: number | null;
  @ApiProperty()
  declare memberLimit: number | null;
  @ApiProperty()
  declare adminLimit: number | null;
  @ApiProperty()
  declare staffLimit: number | null;
  @ApiProperty()
  declare seatLimit: number | null;
  @ApiProperty()
  declare lockerLimit: number | null;
  @ApiProperty()
  declare smsCredits: number | null;
  @ApiProperty()
  declare whatsappCredits: number | null;
  @ApiProperty()
  declare storageLimitBytes: string | null;
  @ApiProperty()
  declare apiAccess: boolean | null;
  @ApiProperty()
  declare exportAccess: boolean | null;
  @ApiProperty()
  declare advancedReports: boolean | null;
  @ApiProperty()
  declare freeTrial: boolean | null;
  @ApiProperty()
  declare trialDays: number | null;
  @ApiProperty()
  declare backupPolicy: PlanBackupPolicy | null;
  @ApiProperty()
  declare supportLevel: PlanSupportLevel | null;
  @ApiProperty()
  declare tierType: PlanTierType | null;
  @ApiProperty()
  declare isPopular: boolean;
  @ApiProperty()
  declare active: boolean;
  @ApiProperty()
  declare revision: number;
}

/**
 * Canonical paginated list response envelope for `GET /api/v1/superadmin/plans/catalog`.
 */
export class SuperadminPlansPricingCatalogListResponseDto {
  @ApiProperty()
  declare success: true;
  @ApiProperty()
  declare message: string;
  @ApiProperty()
  declare data: readonly SuperadminPlansPricingCatalogPlanItemResponseDto[];
  @ApiProperty()
  declare meta: StandalonePaginationMeta;
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare statusCode: number;
}
