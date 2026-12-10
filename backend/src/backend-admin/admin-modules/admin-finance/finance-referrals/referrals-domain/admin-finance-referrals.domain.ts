// RESPONSIBILITY: Pure domain models for referrals and payout vouchers (Rule 89).
// FLOW: AdminFinanceReferralsCommandController | AdminFinanceReferralsQueryController | AdminFinanceReferralsRepository | AdminFinanceReferralsService -> admin-finance-referrals.domain.ts

export interface AdminFinanceReferralDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
  readonly referrerMemberId: string;
  readonly referredMemberNames: string[];
  readonly bonusEarnedMinor: string;
  readonly redeemedMinor: string;
  readonly balanceMinor: string;
  readonly currency: string;
  readonly createdAt: string;
}

export interface AdminFinanceReferralVoucherDomain {
  readonly id: string;
  readonly referralId: string;
  readonly branchId: string;
  readonly amountMinor: string;
  readonly currency: string;
  readonly mode: string;
  readonly utrReference: string | null;
  readonly authorizedBy: string;
  readonly notes: string | null;
  readonly issuedAt: string;
}
