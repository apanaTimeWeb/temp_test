import type {
  AdminFinanceDemoReferrer,
  ReferralPayoutVoucher,
} from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { displayValue } from '@/lib/display_value';

export function mapReferrerRow(
  r: Record<string, unknown>,
  idx: number,
  selectedBranchName: string | undefined,
  uuidMap: Record<number, string>,
): AdminFinanceDemoReferrer {
  const numericId = typeof r.id === 'number' ? r.id : idx + 1;
  uuidMap[numericId] = String(r.id ?? numericId);
  const rawName = r.referrerName ?? r.referrerMemberId;
  const rawCode = r.referrerCode ?? r.referrerMemberId;
  const currency = typeof r.currency === 'string' && r.currency.trim() ? r.currency.trim().toUpperCase() : 'INR';
  const branch = typeof r.branchName === 'string' && r.branchName.trim().length > 0 ? r.branchName : selectedBranchName;
  const phone = typeof r.referrerPhone === 'string' && r.referrerPhone.trim() ? r.referrerPhone.trim() : undefined;
  const lv = r.latestVoucher && typeof r.latestVoucher === 'object' ? (r.latestVoucher as Record<string, unknown>) : null;
  const studentName = displayValue(typeof rawName === 'string' ? rawName : rawName != null ? String(rawName) : null);
  const smartId = displayValue(typeof rawCode === 'string' ? rawCode : rawCode != null ? String(rawCode) : null);

  return {
    id: numericId,
    name: studentName,
    smartId,
    referredNames: Array.isArray(r.referredMemberNames) ? (r.referredMemberNames as string[]) : [],
    bonusEarned: r.bonusEarnedMinor !== undefined ? Number(r.bonusEarnedMinor) : Number(r.bonusEarned ?? 0),
    redeemed: r.redeemedMinor !== undefined ? Number(r.redeemedMinor) : Number(r.redeemed ?? 0),
    balance: r.balanceMinor !== undefined ? Number(r.balanceMinor) : Number(r.balance ?? 0),
    currency,
    branchId: typeof r.branchId === 'string' && r.branchId.trim() ? r.branchId : undefined,
    branch,
    phone,
    ...(lv && lv.id
      ? {
          latestVoucher: buildReferralPayoutVoucher({
            voucherId: String(lv.id),
            referrerId: numericId,
            target: {
              id: numericId,
              name: studentName,
              smartId,
              referredNames: [],
              bonusEarned: 0,
              redeemed: 0,
              balance: 0,
              branch,
              phone,
              currency,
            },
            selectedBranchName,
            amountMinor: Number(lv.amountMinor ?? 0),
            currency: typeof lv.currency === 'string' ? lv.currency : currency,
            mode: String(lv.mode ?? '').toUpperCase() === 'CASH_UPI' ? 'cash_upi' : 'fee_adjustment',
            subChannel:
              String(lv.mode ?? '').toUpperCase() === 'CASH_UPI'
                ? lv.utrReference
                  ? 'UPI Transfer'
                  : 'Counter Cash Handover'
                : 'Fee Credit Note',
            utrReference: typeof lv.utrReference === 'string' && lv.utrReference ? lv.utrReference : undefined,
            disbursedAt: typeof lv.issuedAt === 'string' ? lv.issuedAt.slice(0, 10) : undefined,
            authorizedBy: typeof lv.authorizedBy === 'string' && lv.authorizedBy ? lv.authorizedBy : 'Admin',
            notes: typeof lv.notes === 'string' ? lv.notes : '',
          }),
        }
      : {}),
  };
}

export function buildReferralPayoutVoucher(input: {
  voucherId: string;
  referrerId: number;
  target: AdminFinanceDemoReferrer | undefined;
  selectedBranchName: string | undefined;
  amountMinor: number;
  currency?: string;
  mode: 'fee_adjustment' | 'cash_upi';
  notes: string;
  authorizedBy: string;
  subChannel?: string;
  utrReference?: string;
  invoiceCreditNote?: string;
  disbursedAt?: string;
}): ReferralPayoutVoucher {
  return {
    voucherId: input.voucherId,
    referrerId: input.referrerId,
    studentName: displayValue(input.target?.name ?? null),
    smartId: displayValue(input.target?.smartId ?? null),
    studentPhone: input.target?.phone,
    branch: displayValue(input.target?.branch ?? input.selectedBranchName ?? null),
    amountMinor: input.amountMinor,
    currency: input.currency ?? input.target?.currency ?? 'INR',
    mode: input.mode,
    subChannel: input.subChannel,
    utrReference: input.utrReference,
    invoiceCreditNote: input.invoiceCreditNote,
    disbursedAt:
      input.disbursedAt ||
      new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    authorizedBy: input.authorizedBy,
    notes: input.notes,
  };
}

