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
  return {
    id: numericId,
    name: displayValue(typeof rawName === 'string' ? rawName : rawName != null ? String(rawName) : null),
    smartId: displayValue(typeof rawCode === 'string' ? rawCode : rawCode != null ? String(rawCode) : null),
    referredNames: Array.isArray(r.referredMemberNames) ? (r.referredMemberNames as string[]) : [],
    bonusEarned: r.bonusEarnedMinor !== undefined ? Number(r.bonusEarnedMinor) : Number(r.bonusEarned ?? 0),
    redeemed: r.redeemedMinor !== undefined ? Number(r.redeemedMinor) : Number(r.redeemed ?? 0),
    balance: r.balanceMinor !== undefined ? Number(r.balanceMinor) : Number(r.balance ?? 0),
    branch: typeof r.branchName === 'string' && r.branchName.trim().length > 0 ? r.branchName : selectedBranchName,
  };
}

export function buildReferralPayoutVoucher(input: {
  voucherId: string;
  referrerId: number;
  target: AdminFinanceDemoReferrer | undefined;
  selectedBranchName: string | undefined;
  amountMinor: number;
  mode: 'fee_adjustment' | 'cash_upi';
  notes: string;
  authorizedBy: string;
  subChannel?: string;
  utrReference?: string;
  invoiceCreditNote?: string;
}): ReferralPayoutVoucher {
  return {
    voucherId: input.voucherId,
    referrerId: input.referrerId,
    studentName: displayValue(input.target?.name ?? null),
    smartId: displayValue(input.target?.smartId ?? null),
    branch: displayValue(input.target?.branch ?? input.selectedBranchName ?? null),
    amountMinor: input.amountMinor,
    mode: input.mode,
    subChannel: input.subChannel,
    utrReference: input.utrReference,
    invoiceCreditNote: input.invoiceCreditNote,
    disbursedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    authorizedBy: input.authorizedBy,
    notes: input.notes,
  };
}

