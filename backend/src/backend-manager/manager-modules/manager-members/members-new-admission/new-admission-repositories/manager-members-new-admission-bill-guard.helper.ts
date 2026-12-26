// RESPONSIBILITY: Server-side admission payable sanity check allowing double discounts while blocking negative/tampered bills (S04 #1/#6).
// FLOW: ManagerMembersNewAdmissionRepository.admitMember -> validateAndNormalizeAdmissionAmounts

import { BadRequestException } from '@nestjs/common';

export interface NormalizedAdmissionAmounts {
  readonly paidBig: bigint;
  readonly dueBig: bigint;
  readonly discountBig: bigint;
  readonly depositBig: bigint;
  readonly grossBig: bigint;
  readonly netPayableBig: bigint;
}

/** Resolves optional per-shift rate override from admin_membership_plans.shift_rates_minor, falling back to plan base price. */
export function resolvePlanShiftPriceMinor(
  basePriceMinor: string | number | null | undefined,
  shiftRatesMinor: Record<string, unknown> | null | undefined,
  shiftName?: string | null,
): string | number | null | undefined {
  if (!shiftRatesMinor || typeof shiftRatesMinor !== 'object' || !shiftName?.trim()) return basePriceMinor;
  const raw = shiftName.trim().toLowerCase();
  const compact = raw.replace(/[^a-z0-9]/g, '');
  const candidates = [
    raw,
    compact,
    compact.includes('full') ? 'fullday' : '',
    compact.includes('morning') ? 'morning' : '',
    compact.includes('afternoon') ? 'afternoon' : '',
    compact.includes('evening') ? 'evening' : '',
    compact.includes('night') ? 'night' : '',
  ].filter(Boolean);
  for (const [k, v] of Object.entries(shiftRatesMinor)) {
    const keyNorm = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (candidates.includes(k.toLowerCase()) || candidates.includes(keyNorm)) {
      const n = Number(v);
      if (Number.isSafeInteger(n) && n >= 0) return n;
    }
  }
  return basePriceMinor;
}

/**
 * Allows combined plan/duration + coupon discounts ("double discount") while guaranteeing:
 * 1) No negative paid/due/discount/deposit amounts.
 * 2) Total discount cannot exceed gross payable (never negative net bill).
 * 3) If no coupon is attached, total discount cannot exceed plan base price when net payable is forced to 0.
 */
export function validateAndNormalizeAdmissionAmounts(params: {
  readonly amountPaidMinor: number;
  readonly dueFeeMinor?: number;
  readonly discountMinor?: number;
  readonly securityDepositMinor?: number;
  readonly planPriceMinor?: string | number | null;
  readonly hasCoupon: boolean;
}): NormalizedAdmissionAmounts {
  const paidBig = BigInt(params.amountPaidMinor);
  const dueBig = BigInt(params.dueFeeMinor ?? 0);
  const discountBig = BigInt(params.discountMinor ?? 0);
  const depositBig = BigInt(params.securityDepositMinor ?? 0);

  if (paidBig < 0n || dueBig < 0n || discountBig < 0n || depositBig < 0n) {
    throw new BadRequestException('Admission payment, due, discount, and deposit amounts must be non-negative.');
  }

  const grossBig = paidBig + dueBig + discountBig;
  if (discountBig > grossBig) {
    throw new BadRequestException('Total discount cannot exceed gross admission payable amount.');
  }

  const rawPlanPrice = params.planPriceMinor !== null && params.planPriceMinor !== undefined && /^\d+$/.test(String(params.planPriceMinor))
    ? BigInt(params.planPriceMinor)
    : 0n;
  if (!params.hasCoupon && rawPlanPrice > 0n && paidBig + dueBig === 0n && discountBig > rawPlanPrice) {
    throw new BadRequestException('Discount cannot exceed plan price without an applied coupon.');
  }

  const netPayableBig = grossBig - discountBig;
  if (paidBig > netPayableBig) {
    throw new BadRequestException('Paid amount cannot exceed net payable after discounts.');
  }

  return { paidBig, dueBig: netPayableBig - paidBig, discountBig, depositBig, grossBig, netPayableBig };
}
