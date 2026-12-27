// RESPONSIBILITY: Internal TypeScript contracts for referral bonus actor scope, SQL rows, and member options.
// FLOW: controllers | services | repositories | mappers -> manager-members-referral-bonus.types.ts

export interface ManagerReferralActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerReferralSqlRow {
  readonly id: string;
  readonly branch_id: string;
  readonly referrer_member_id: string;
  readonly referrer_name: string;
  readonly referred_member_names: string[];
  readonly bonus_earned_minor: string;
  readonly redeemed_minor: string;
  readonly balance_minor: string;
  readonly currency: string;
  readonly created_at: string;
  readonly created_date?: string | null;
  readonly latest_voucher_id?: string | null;
  readonly latest_mode: string | null;
  readonly latest_notes: string | null;
  readonly planned_method?: string | null;
}

export interface ManagerReferralMemberOption {
  readonly id: string;
  readonly memberCode: string | null;
  readonly name: string;
  readonly phone: string;
  readonly seatCode: string | null;
  readonly status: string;
  readonly monthlyFeeMinor?: string;
  readonly planName?: string | null;
  readonly expiryDate?: string | null;
  readonly currency?: string;
}

export interface ManagerReferralListFilters {
  readonly branchId?: string;
  readonly status?: string;
  readonly method?: string;
  readonly search?: string;
  readonly dateFrom?: string;
  readonly dateTo?: string;
  readonly page?: number;
  readonly limit?: number;
}
