// RESPONSIBILITY: Pure SQL-to-domain mappers, LIKE wildcard escaper, and strict calendar date helper for referrals (Rule 89).
// FLOW: repositories | service -> admin-finance-referrals.mapper.ts -> domain output

import { ADMIN_FINANCE_REFERRALS_ISO_DATE_REGEX } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';

import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';
import type {
  ReferralSqlRow,
  VoucherSqlRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-types/admin-finance-referrals.types.js';

export function escapeReferralsLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, '\\$&');
}

export function isValidReferralCalendarDate(value: string): boolean {
  if (!ADMIN_FINANCE_REFERRALS_ISO_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map((p) => Number.parseInt(p, 10));
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function mapReferralRow(r: ReferralSqlRow): AdminFinanceReferralDomain {
  return {
    id: r.id,
    libraryId: r.library_id,
    branchId: r.branch_id,
    ...(r.branch_name !== undefined ? { branchName: r.branch_name } : {}),
    referrerMemberId: r.referrer_member_id,
    ...(r.referrer_name !== undefined ? { referrerName: r.referrer_name } : {}),
    ...(r.referrer_code !== undefined ? { referrerCode: r.referrer_code } : {}),
    ...(r.referrer_phone !== undefined ? { referrerPhone: r.referrer_phone } : {}),
    referredMemberNames: Array.isArray(r.referred_member_names) ? r.referred_member_names : [],
    bonusEarnedMinor: String(r.bonus_earned_minor),
    redeemedMinor: String(r.redeemed_minor),
    balanceMinor: String(r.balance_minor),
    currency: r.currency,
    ...(r.latest_voucher_id
      ? {
          latestVoucher: {
            id: r.latest_voucher_id,
            amountMinor: String(r.latest_voucher_amount_minor ?? '0'),
            currency: r.latest_voucher_currency ?? r.currency,
            mode: r.latest_voucher_mode ?? 'FEE_ADJUSTMENT',
            utrReference: r.latest_voucher_utr ?? null,
            authorizedBy: r.latest_voucher_authorized_by ?? 'ADMIN',
            notes: r.latest_voucher_notes ?? null,
            ...(r.latest_voucher_student_upi !== undefined ? { studentUpi: r.latest_voucher_student_upi } : {}),
            ...(r.latest_voucher_sub_channel !== undefined ? { subChannel: r.latest_voucher_sub_channel } : {}),
            ...(r.latest_voucher_invoice_credit_note !== undefined ? { invoiceCreditNote: r.latest_voucher_invoice_credit_note } : {}),
            issuedAt:
              r.latest_voucher_issued_at instanceof Date
                ? r.latest_voucher_issued_at.toISOString()
                : String(r.latest_voucher_issued_at ?? r.created_at),
          },
        }
      : {}),
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  };
}

export function mapVoucherRow(v: VoucherSqlRow): AdminFinanceReferralVoucherDomain {
  return {
    id: v.id,
    referralId: v.referral_id,
    branchId: v.branch_id,
    amountMinor: String(v.amount_minor),
    currency: v.currency,
    mode: v.mode,
    utrReference: v.utr_reference,
    authorizedBy: v.authorized_by,
    notes: v.notes,
    ...(v.student_upi !== undefined ? { studentUpi: v.student_upi } : {}),
    ...(v.sub_channel !== undefined ? { subChannel: v.sub_channel } : {}),
    ...(v.invoice_credit_note !== undefined ? { invoiceCreditNote: v.invoice_credit_note } : {}),
    issuedAt: v.created_at instanceof Date ? v.created_at.toISOString() : String(v.created_at),
  };
}
