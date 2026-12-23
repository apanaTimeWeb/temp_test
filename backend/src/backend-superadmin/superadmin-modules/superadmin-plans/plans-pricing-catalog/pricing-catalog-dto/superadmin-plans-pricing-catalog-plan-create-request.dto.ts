// RESPONSIBILITY: Request DTO and Zod schema for creating a SaaS pricing catalog plan (Rule 3 & Rule 116).
// FLOW: SuperadminPlansPricingCatalogPlanCreateService | SuperadminPlansPricingCatalogPlanUpdateRequestDto -> SuperadminPlansPricingCatalogPlanCreateRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-constants/superadmin-plans-pricing-catalog-constants.js';

import type { PlanBackupPolicy, PlanSupportLevel, PlanTierType } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-types/superadmin-plans-pricing-catalog-types.js';

/**
 * Runtime Zod validation schema for creating a pricing plan.
 * Rejects unknown properties (strict edge validation, Rule 37) and enforces minor-unit integer bounds (Rule 109).
 */
export const PlanCreateRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    currency: z.enum(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.SUPPORTED_CURRENCIES),
    monthlyMinor: z.string().regex(/^(0|[1-9][0-9]{0,18})$/),
    halfYearlyMinor: z.string().regex(/^(0|[1-9][0-9]{0,18})$/).nullable(),
    yearlyMinor: z.string().regex(/^(0|[1-9][0-9]{0,18})$/).nullable(),
    branchLimit: z.number().int().min(1).max(10_000).nullable(),
    memberLimit: z.number().int().min(0).max(10_000_000),
    adminLimit: z.number().int().min(1).max(1_000).nullable(),
    staffLimit: z.number().int().min(1).max(5_000).nullable(),
    seatLimit: z.number().int().min(0).max(1_000_000).nullable(),
    lockerLimit: z.number().int().min(0).max(1_000_000).nullable(),
    smsCredits: z.number().int().min(0).max(1_000_000).nullable(),
    whatsappCredits: z.number().int().min(0).max(1_000_000).nullable(),
    storageLimitBytes: z.string().regex(/^(0|[1-9][0-9]{0,18})$/).nullable(),
    apiAccess: z.boolean().nullable(),
    exportAccess: z.boolean().nullable(),
    advancedReports: z.boolean().nullable(),
    freeTrial: z.boolean().nullable(),
    trialDays: z.number().int().min(0).max(90).nullable(),
    backupPolicy: z.enum(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.BACKUP_POLICIES).nullable(),
    supportLevel: z.enum(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.SUPPORT_LEVELS).nullable(),
    tierType: z.enum(SUPERADMIN_PLANS_PRICING_CATALOG_CONSTANTS.TIER_TYPES).nullable(),
    isPopular: z.boolean(),
    active: z.boolean(),
  })
  .strict();

/**
 * Strongly-typed create request DTO for `POST /api/v1/superadmin/plans/catalog`.
 * Intent: Validate and document every plan catalog input field aligned with frontend `SUPERADMIN_SUBSCRIPTIONS_PLAN_SCHEMA`.
 * Edge Cases: Unknown keys fail closed; monetary amounts are integer minor-unit strings paired with ISO currency.
 * Side Effects: None.
 * AI Notes: OpenAPI schema contract per Rule 116.
 */
export class SuperadminPlansPricingCatalogPlanCreateRequestDto {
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
  declare memberLimit: number;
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
}
