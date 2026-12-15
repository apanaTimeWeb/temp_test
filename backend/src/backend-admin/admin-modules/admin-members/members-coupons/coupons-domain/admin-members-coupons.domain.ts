// RESPONSIBILITY: Pure domain model for member discount coupons (Rule 89).
// FLOW: AdminMembersCouponsCommandController | AdminMembersCouponsMapper | AdminMembersCouponsQueryController | AdminMembersCouponsRepository | +1 more -> admin-members-coupons.domain.ts

export interface AdminMembersCouponDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly code: string;
  readonly discountType: 'FLAT' | 'PERCENT';
  readonly discountValue: number;
  readonly currency: string;
  readonly currencyCode?: string;
  readonly amountUnit?: 'major' | 'minor';
  readonly usedCount: number;
  readonly maxUses: number;
  readonly validUntil: string;
  readonly branchApplicability: string | null;
  readonly status: string;
  readonly createdAt: string;
}
