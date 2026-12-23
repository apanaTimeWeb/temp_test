// RESPONSIBILITY: Pure TypeScript contracts for plans-pricing-catalog (Rule 4).
// FLOW: SuperadminPlansPricingCatalogFilterDto | SuperadminPlansPricingCatalogPlanCreateRequestDto | SuperadminPlansPricingCatalogPlanItemResponseDto | SuperadminPlansPricingCatalogPricingPlanDomain | +5 more -> superadmin-plans-pricing-catalog-types.ts

/**
 * Supported billing cycles in the pricing catalog UI.
 */
export type PlanBillingCycle = 'monthly' | 'half_yearly' | 'annual';

/**
 * Supported backup policy tiers for a SaaS subscription plan.
 */
export type PlanBackupPolicy = 'Daily' | 'Weekly' | 'Realtime';

/**
 * Supported support SLA tiers for a SaaS subscription plan.
 */
export type PlanSupportLevel = 'Standard' | 'Priority' | 'Dedicated 24/7';

/**
 * Supported plan tier categories.
 */
export type PlanTierType = 'Starter' | 'Professional' | 'Enterprise' | 'Custom';

/**
 * Pure domain representation of a SaaS pricing catalog plan.
 * Intent: Decouple business logic and API mappers from TypeORM entity internals.
 * Edge Cases: Monetary amounts are integer minor-unit strings to preserve 64-bit precision (Rule 109).
 * Side Effects: None.
 * AI Notes: Mirrors frontend `SuperadminSubscriptionPlan` plus persisted revision/currency fields.
 */
export interface PricingPlanDomainRecord {
  readonly id: string;
  readonly name: string;
  readonly currency: string;
  readonly monthlyMinor: string;
  readonly halfYearlyMinor: string | null;
  readonly yearlyMinor: string | null;
  readonly branchLimit: number | null;
  readonly memberLimit: number | null;
  readonly adminLimit: number | null;
  readonly staffLimit: number | null;
  readonly seatLimit: number | null;
  readonly lockerLimit: number | null;
  readonly smsCredits: number | null;
  readonly whatsappCredits: number | null;
  readonly storageLimitBytes: string | null;
  readonly apiAccess: boolean | null;
  readonly exportAccess: boolean | null;
  readonly advancedReports: boolean | null;
  readonly freeTrial: boolean | null;
  readonly trialDays: number | null;
  readonly backupPolicy: PlanBackupPolicy | null;
  readonly supportLevel: PlanSupportLevel | null;
  readonly tierType: PlanTierType | null;
  readonly isPopular: boolean;
  readonly active: boolean;
  readonly revision: number;
}

/**
 * Filter criteria supported by pricing catalog list queries.
 */
export interface PricingPlanFilterCriteria {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly tierType?: PlanTierType;
  readonly isPopular?: boolean;
  readonly active?: boolean;
  readonly sortBy?: 'id' | 'name' | 'monthlyMinor' | 'tierType' | 'createdAt' | 'updatedAt';
  readonly sortOrder?: 'ASC' | 'DESC';
}
