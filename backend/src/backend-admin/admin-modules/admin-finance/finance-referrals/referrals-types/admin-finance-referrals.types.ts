// RESPONSIBILITY: Local SQL row, input, actor, audit, outbox, and validation types for finance referrals.
// FLOW: mappers | repositories | service | controllers -> admin-finance-referrals.types.ts

export interface ReferralSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  referrer_member_id: string;
  referrer_name?: string | null;
  referrer_code?: string | null;
  referrer_phone?: string | null;
  referred_member_names: string[];
  bonus_earned_minor: string;
  redeemed_minor: string;
  balance_minor: string;
  currency: string;
  latest_voucher_id?: string | null;
  latest_voucher_amount_minor?: string | null;
  latest_voucher_currency?: string | null;
  latest_voucher_mode?: string | null;
  latest_voucher_utr?: string | null;
  latest_voucher_authorized_by?: string | null;
  latest_voucher_notes?: string | null;
  latest_voucher_student_upi?: string | null;
  latest_voucher_sub_channel?: string | null;
  latest_voucher_invoice_credit_note?: string | null;
  latest_voucher_issued_at?: Date | string | null;
  created_at: Date | string;
}

export interface VoucherSqlRow {
  id: string;
  branch_id: string;
  referral_id: string;
  amount_minor: string;
  currency: string;
  mode: string;
  utr_reference: string | null;
  authorized_by: string;
  notes: string | null;
  student_upi?: string | null;
  sub_channel?: string | null;
  invoice_credit_note?: string | null;
  created_at: Date | string;
}

export interface ReferralCreateInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly referrerMemberId: string;
  readonly referredMemberNames: string[];
  readonly bonusEarnedMinor: number;
  readonly currency: string;
}

export interface ReferralVoucherCreateInput {
  readonly amountMinor: number;
  readonly mode: string;
  readonly utrReference: string | null;
  readonly authorizedBy: string;
  readonly notes: string | null;
  readonly studentUpi?: string | null;
  readonly subChannel?: string | null;
  readonly invoiceCreditNote?: string | null;
}

export interface ReferralActorContext {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface ReferralAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly oldValue?: Readonly<Record<string, unknown>> | null;
  readonly newValue?: Readonly<Record<string, unknown>> | null;
}

export interface ReferralOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface ReferralValidationError {
  readonly field: string;
  readonly message: string;
}

export interface LockedReferralForDelete {
  readonly id: string;
  readonly branchId: string;
  readonly referrerMemberId: string;
  readonly bonusEarnedMinor: string;
  readonly redeemedMinor: string;
  readonly balanceMinor: string;
  readonly currency: string;
  readonly hasVouchers: boolean;
}
