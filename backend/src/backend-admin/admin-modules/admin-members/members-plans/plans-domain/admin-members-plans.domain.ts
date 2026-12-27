// RESPONSIBILITY: Pure domain model for tenant membership plans (Rule 89).
// FLOW: AdminMembersPlansCommandController | AdminMembersPlansMapper | AdminMembersPlansQueryController | AdminMembersPlansRepository | +1 more -> admin-members-plans.domain.ts

export interface AdminMembersPlanDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly name: string;
  readonly priceMinor: string;
  readonly currency: string;
  readonly durationLabel: string;
  readonly durationDays: number;
  readonly features: string[];
  readonly shiftRatesMinor: Record<string, number> | null;
  readonly multiShiftDiscount: string | null;
  readonly branchApplicability: string | null;
  readonly applicableShiftIds: string[];
  readonly shiftSelectionMode: string;
  readonly comparePriceMinor: string | null;
  readonly status: string;
  readonly subscribers?: number;
  readonly createdAt: string;
}

export interface AdminMembersPlanShiftOptionDomain {
  readonly id: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly monthlyPriceMinor: string;
  readonly active: boolean;
}

export interface AdminMembersShiftPriceRuleDomain {
  readonly id: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly monthlyPrice: number;
  readonly hours: string;
  readonly badge: string;
}

export interface AdminMembersDurationTierRuleDomain {
  readonly id: string;
  readonly name: string;
  readonly months: number;
  readonly discountPercent: number;
}

export interface AdminMembersPricingRulesDomain {
  readonly shifts: AdminMembersShiftPriceRuleDomain[];
  readonly durationTiers: AdminMembersDurationTierRuleDomain[];
  readonly lockerMonthlyFee: number;
  readonly reservedSeatMonthlyFee: number;
  readonly multiShiftDiscountPercent: number;
  readonly defaultRegistrationFee: number;
  readonly defaultSecurityDeposit: number;
  readonly defaultReferralBonus?: number;
}

export interface AdminMembersPlansKpisDomain {
  readonly totalPlans: number;
  readonly activePlans: number;
  readonly inactivePlans: number;
  readonly totalSubscribers: number;
}
