import { formatReferralLocalIsoDate } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusFormatting';

export const formatReferralInr = (amount: number, currency = 'INR'): string => {
  const safeCurrency = /^[A-Z]{3}$/.test(currency) ? currency : 'INR';
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const hasDecimals = Math.abs(safeAmount % 1) > 1e-6;
  try {
    return new Intl.NumberFormat(safeCurrency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    }).format(safeAmount);
  } catch {
    return `${safeCurrency} ${safeAmount.toFixed(hasDecimals ? 2 : 0)}`;
  }
};

export interface ReferrerParsedDetails {
  name: string;
  smartId: string;
  memberUuid?: string;
  phone?: string;
  seat?: string;
  currentPlan?: string;
  monthlyFee?: number;
  nextRenewalDate?: string;
}

export function parseBonusNumber(bonus: string | number): number {
  if (typeof bonus === 'number') return Number.isFinite(bonus) ? bonus : 0;
  const digits = String(bonus).replace(/[^0-9.]/g, '');
  const num = parseFloat(digits);
  return Number.isFinite(num) ? num : 0;
}

export interface ReferrerCandidateLookup {
  id: string;
  memberUuid?: string;
  name: string;
  phone?: string;
  seat?: string;
  planName?: string;
  expiryDate?: string;
  monthlyFee?: number;
}

export function parseReferrerInfo(
  referrerStr: string,
  candidates: ReadonlyArray<ReferrerCandidateLookup> = [],
  referrerMemberId?: string,
): ReferrerParsedDetails {
  const match = (referrerStr || '').match(/^(.*?)\s*(?:\((.*?)\))?$/);
  const name = match && match[1] ? match[1].trim() : (referrerStr || '').trim();
  const smartId = match && match[2] ? match[2].trim() : '';
  const candidate = candidates.find(
    (c) =>
      (referrerMemberId && c.memberUuid === referrerMemberId) ||
      (smartId && c.id === smartId) ||
      (name && c.name.toLowerCase() === name.toLowerCase()),
  );
  return {
    name,
    smartId: smartId || candidate?.id || '',
    memberUuid: candidate?.memberUuid || referrerMemberId,
    phone: candidate?.phone ?? '',
    seat: candidate?.seat ?? '',
    currentPlan: candidate?.planName || (candidate ? 'Active Plan' : '—'),
    monthlyFee: candidate?.monthlyFee ?? 0,
    nextRenewalDate: candidate?.expiryDate || formatReferralLocalIsoDate(),
  };
}

/** Deep link to Finance Renewals using non-PII UUID identifiers only (no member name in URL). */
export function getReferralRenewalFinanceUrl(memberId: string, discount: number, refId: string): string {
  const params = new URLSearchParams();
  if (memberId) params.set('memberId', memberId.trim());
  if (discount) params.set('discount', String(discount));
  if (refId) params.set('refId', refId);
  return `/frontend_manager/manager_finance/finance_renewals?${params.toString()}`;
}

export function applyReferralBonusToNextRenewal(
  referralId: string,
  referrer: string,
  referred: string,
  discountAmount: number,
  candidates: ReadonlyArray<ReferrerCandidateLookup> = [],
): { success: boolean; netFee: number; message: string } {
  const referrerDetails = parseReferrerInfo(referrer, candidates);
  const standardFee = referrerDetails.monthlyFee ?? 0;
  const netFee = Math.max(0, standardFee - discountAmount);

  if (typeof window !== 'undefined') {
    try {
      const newEntry = {
        id: `RNW-ADJ-${Date.now().toString().slice(-4)}`,
        referralId,
        referrerName: referrerDetails.name,
        referrerSmartId: referrerDetails.smartId,
        referredStudent: referred,
        standardFee,
        discountAmount,
        netFee,
        appliedDate: formatReferralLocalIsoDate(),
        status: 'Adjusted in Renewal',
      };
      window.dispatchEvent(new CustomEvent('manager_referral_adjusted_in_renewal', { detail: newEntry }));
    } catch {
      /* ignore event fallback */
    }
  }

  return {
    success: true,
    netFee,
    message: `${formatReferralInr(discountAmount)} referral discount applied to ${referrerDetails.name}'s next renewal. Net fee: ${formatReferralInr(netFee)}.`,
  };
}
