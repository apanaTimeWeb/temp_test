// RESPONSIBILITY: Pure SQL-row to domain mapper with exact minor-unit formatting and DB-derived status (no note heuristics).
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

function getCurrencyDecimals(currency: string): number {
  const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2; } catch { return 2; }
}

export function minorToRoundedMajorBigInt(rawMinor: string | bigint, currency = 'INR'): bigint {
  const big = typeof rawMinor === 'bigint' ? rawMinor : BigInt(String(rawMinor).trim() || '0');
  const decimals = getCurrencyDecimals(currency);
  if (decimals === 0) return big;
  const factor = 10n ** BigInt(decimals);
  const half = factor / 2n;
  return big >= 0n ? (big + half) / factor : -(((-big) + half) / factor);
}

export function formatExactMinorCurrency(rawMinor: bigint, currency: string): string {
  const safeCurrency = /^[A-Z]{3}$/.test(currency) ? currency : 'INR';
  const decimals = getCurrencyDecimals(safeCurrency);
  const factor = 10n ** BigInt(decimals);
  const hasFraction = decimals > 0 && rawMinor % factor !== 0n;
  const abs = rawMinor < 0n ? -rawMinor : rawMinor;
  const sign = rawMinor < 0n ? '-' : '';
  const majorStr = decimals === 0 ? `${sign}${abs.toString()}` : `${sign}${(abs / factor).toString()}.${String(abs % factor).padStart(decimals, '0')}`;
  try {
    return new Intl.NumberFormat(safeCurrency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: hasFraction ? decimals : 0,
      maximumFractionDigits: hasFraction ? decimals : 0,
    }).format(Number(majorStr));
  } catch {
    return `${safeCurrency} ${hasFraction ? majorStr : `${sign}${(abs / factor).toString()}`}`;
  }
}

export class ManagerMembersReferralBonusMapper {
  static toDomain(row: ManagerReferralSqlRow): ManagerReferralBonusDomain {
    const bonusBig = BigInt(row.bonus_earned_minor || '0');
    const redeemedBig = BigInt(row.redeemed_minor || '0');
    const balanceBig = BigInt(row.balance_minor || '0');
    // Derive status strictly from persisted DB amounts and voucher mode (never free-text note substrings).
    const status = redeemedBig <= 0n
      ? 'Pending'
      : balanceBig > 0n
        ? 'Partial'
        : row.latest_mode === 'FEE_ADJUSTMENT'
          ? 'Adjusted in Renewal'
          : 'Credited';
    const currency = row.currency || 'INR';
    const formattedBonus = formatExactMinorCurrency(bonusBig, currency);
    const effectiveMode = row.latest_mode ?? row.planned_method ?? null;
    const displayMethod = !effectiveMode
      ? '—'
      : effectiveMode === 'CASH_UPI'
        ? 'UPI Cash'
        : 'Fee Discount';
    const localDate = typeof row.created_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.created_date)
      ? row.created_date
      : row.created_at.slice(0, 10);

    return {
      id: row.id,
      branchId: row.branch_id,
      referrerMemberId: row.referrer_member_id,
      referrer: row.referrer_name,
      referred: Array.isArray(row.referred_member_names) ? row.referred_member_names.join(', ') : '',
      date: localDate,
      status,
      bonus: formattedBonus,
      bonusMinor: parseSafeRefMinor(bonusBig),
      redeemedMinor: parseSafeRefMinor(redeemedBig),
      balanceMinor: parseSafeRefMinor(balanceBig),
      currency,
      method: displayMethod,
      plannedMethod: row.planned_method ?? null,
      latestMode: row.latest_mode ?? null,
      latestVoucherId: row.latest_voucher_id ?? null,
    };
  }
}
