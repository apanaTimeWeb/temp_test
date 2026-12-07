// RESPONSIBILITY: Pure domain models for referrals and payout vouchers (Rule 89).
export interface AdminFinanceReferralDomain {
  readonly id: string;
  readonly gymId: string;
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
  readonly voucherCode: string;
  readonly amountMinor: string;
  readonly currency: string;
  readonly status: string;
  readonly issuedAt: string;
}
