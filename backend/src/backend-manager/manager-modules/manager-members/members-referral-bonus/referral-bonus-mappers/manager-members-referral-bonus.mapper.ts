// RESPONSIBILITY: Pure SQL-row to domain mapper with BigInt-safe minor unit formatting (Rule 89, 109).
// FLOW: repositories -> ManagerMembersReferralBonusMapper -> ManagerReferralBonusDomain

import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type { ManagerReferralSqlRow } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

export function parseSafeRefMinor(raw: string | number | bigint | null | undefined): number {
  if (raw === null || raw === undefined) return 0;
  const big = typeof raw === 'bigint' ? raw : BigInt(String(raw).trim() || '0');
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (big > maxSafe) return Number.MAX_SAFE_INTEGER;
  if (big < -maxSafe) return -Number.MAX_SAFE_INTEGER;
  return Number(big);
}

export function minorToRoundedMajorBigInt(rawMinor: string | bigint): bigint {
  const big = typeof rawMinor === 'bigint' ? rawMinor : BigInt(String(rawMinor).trim() || '0');
  return big >= 0n ? (big + 50n) / 100n : -(((-big) + 50n) / 100n);
}

export class ManagerMembersReferralBonusMapper {
  static toDomain(row: ManagerReferralSqlRow): ManagerReferralBonusDomain {
    const bonusBig = BigInt(row.bonus_earned_minor || '0');
    const redeemedBig = BigInt(row.redeemed_minor || '0');
    const balanceBig = BigInt(row.balance_minor || '0');
    const isRenewalAdjusted = typeof row.latest_notes === 'string' && row.latest_notes.toLowerCase().includes('renewal');
    const status = redeemedBig > 0n
      ? (isRenewalAdjusted ? 'Adjusted in Renewal' : balanceBig === 0n ? 'Credited' : 'Partial')
      : 'Pending';
    const rupees = minorToRoundedMajorBigInt(bonusBig);
    const formattedBonus = row.currency === 'INR'
      ? `₹${Number(rupees).toLocaleString('en-IN')}`
      : `${row.currency} ${rupees.toString()}`;
    const displayMethod = row.latest_mode === 'CASH_UPI' ? 'UPI Cash' : 'Fee Discount';

    return {
      id: row.id,
      branchId: row.branch_id,
      referrerMemberId: row.referrer_member_id,
      referrer: row.referrer_name,
      referred: Array.isArray(row.referred_member_names) ? row.referred_member_names.join(', ') : '',
      date: row.created_at.slice(0, 10),
      status,
      bonus: formattedBonus,
      bonusMinor: parseSafeRefMinor(bonusBig),
      redeemedMinor: parseSafeRefMinor(redeemedBig),
      balanceMinor: parseSafeRefMinor(balanceBig),
      currency: row.currency,
      method: displayMethod,
    };
  }
}
