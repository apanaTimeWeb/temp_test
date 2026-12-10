// RESPONSIBILITY: Pure TypeScript contracts for plans-promotions (Rule 4).
// FLOW: SuperadminPlansPromotionsFilterDto | SuperadminPlansPromotionsPromotionCreateRequestDto | SuperadminPlansPromotionsPromotionDomain | SuperadminPlansPromotionsPromotionItemResponseDto | +5 more -> superadmin-plans-promotions-types.ts

/**
 * Supported promotion discount calculation modes.
 */
export type PromotionDiscountKind = 'PERCENT' | 'FIXED';

/**
 * Derived UI lifecycle status for a promotion campaign.
 */
export type PromotionCampaignStatus = 'Active' | 'Expired';

/**
 * Pure domain representation of a SaaS promotion campaign.
 * Intent: Decouple business logic and API mappers from TypeORM entity internals.
 * Edge Cases: Fixed discount amounts use integer minor units paired with ISO currency (Rule 109).
 * Side Effects: None.
 * AI Notes: `status` (`Active` | `Expired`) is derived at read time from `active` and `expiresAt`.
 */
export interface PromotionDomainRecord {
  readonly id: string;
  readonly code: string;
  readonly description: string | null;
  readonly active: boolean;
  readonly discountKind: PromotionDiscountKind;
  readonly discountAmountMinor: string | null;
  readonly currency: string | null;
  readonly discountPercent: number | null;
  readonly expiresAt: string | null;
  readonly maxUses: number;
  readonly usesCount: number;
  readonly status: PromotionCampaignStatus;
  readonly revision: number;
}

/**
 * Filter criteria supported by promotion list queries.
 */
export interface PromotionFilterCriteria {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly active?: boolean;
  readonly discountKind?: PromotionDiscountKind;
  readonly sortBy?: 'id' | 'code' | 'expiresAt' | 'usesCount' | 'createdAt' | 'updatedAt';
  readonly sortOrder?: 'ASC' | 'DESC';
}
