// RESPONSIBILITY: Domain contracts for manager referral bonus matching ReferralRow.
// FLOW: ManagerMembersReferralBonusCommandController | ManagerMembersReferralBonusQueryController | ManagerMembersReferralBonusRepository | ManagerMembersReferralBonusService -> manager-members-referral-bonus.domain.ts

export interface ManagerReferralBonusDomain {
  id: string;
  branchId: string;
  referrerMemberId: string;
  referrer: string;
  referred: string;
  date: string;
  status: string;
  bonus: string;
  bonusMinor: number;
  redeemedMinor: number;
  balanceMinor: number;
  currency: string;
  method: string;
  plannedMethod?: string | null;
  latestMode?: string | null;
  latestVoucherId?: string | null;
}
