import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';

export function mapReferrerRow(
  r: Record<string, unknown>,
  idx: number,
  selectedBranchName: string | undefined,
  uuidMap: Record<number, string>
): AdminFinanceDemoReferrer {
  const numericId = typeof r.id === 'number' ? r.id : idx + 1;
  uuidMap[numericId] = String(r.id ?? numericId);
  return {
    id: numericId,
    name: String(r.referrerName ?? r.referrerMemberId ?? 'Referrer'),
    smartId: String(r.referrerCode ?? r.referrerMemberId ?? '—'),
    referredNames: Array.isArray(r.referredMemberNames) ? (r.referredMemberNames as string[]) : [],
    bonusEarned: r.bonusEarnedMinor !== undefined ? Number(r.bonusEarnedMinor) : Number(r.bonusEarned ?? 0),
    redeemed: r.redeemedMinor !== undefined ? Number(r.redeemedMinor) : Number(r.redeemed ?? 0),
    balance: r.balanceMinor !== undefined ? Number(r.balanceMinor) : Number(r.balance ?? 0),
    branch: r.branchName ? String(r.branchName) : selectedBranchName,
  };
}
