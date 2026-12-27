// RESPONSIBILITY: Module-local helpers for billing-month cycle resolution, authoritative monthly fee guard, and locker renewal extension.
// FLOW: ManagerFinanceCollectFeeRepository -> manager-finance-collect-fee-cycle.helper.ts -> PostgreSQL

import { ManagerFinanceCollectFeeValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import { parseSafeMinorBigInt } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerCollectFeeWriteInput } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Adds UTC calendar months while clamping end-of-month days (e.g., Jan 31 + 1m -> Feb 28/29). */
export function addUtcCalendarMonths(dateIso: string, months: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!m) return dateIso;
  const total = Number(m[1]) * 12 + (Number(m[2]) - 1) + months;
  const year = Math.floor(total / 12);
  const monthIdx = ((total % 12) + 12) % 12;
  const maxDay = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, monthIdx, Math.min(Number(m[3]), maxDay))).toISOString().slice(0, 10);
}

/** Resolves billing cycle start/end honoring explicit periodStart or billingMonth (YYYY-MM) for monthly collections. */
export function resolveCycleBounds(
  input: ManagerCollectFeeWriteInput,
  memberExpiryDate: string | null | undefined,
  monthsCount: number,
): { billingMonthStart: string | null; baseCycleStart: string; computedPeriodStart: string | null; computedPeriodEnd: string | null } {
  const isRenewalCycle = input.collectionType === 'monthly' && input.amountMinor > 0;
  const isLockerCycle = input.collectionType === 'locker' && input.amountMinor > 0;
  const billingMonthStart =
    (isRenewalCycle || isLockerCycle) && input.billingMonth && YEAR_MONTH_RE.test(input.billingMonth)
      ? `${input.billingMonth}-01`
      : null;
  const activeExpiry = memberExpiryDate && memberExpiryDate > input.businessDate ? memberExpiryDate : null;
  // Prioritize active member expiry over a default current-month billingMonth unless billingMonth explicitly advances past expiry.
  const effectiveBillingStart =
    billingMonthStart && (!activeExpiry || billingMonthStart > activeExpiry)
      ? billingMonthStart
      : null;
  const baseCycleStart =
    input.periodStart
    ?? effectiveBillingStart
    ?? activeExpiry
    ?? input.businessDate;
  const computedPeriodStart = isRenewalCycle || isLockerCycle || input.periodStart ? baseCycleStart : null;
  const computedPeriodEnd = isRenewalCycle || isLockerCycle
    ? (input.periodEnd ?? addUtcCalendarMonths(baseCycleStart, monthsCount))
    : (input.periodEnd ?? null);
  return { billingMonthStart, baseCycleStart, computedPeriodStart, computedPeriodEnd };
}

/** Computes authoritative cycle gross minor units aligned with FE cycleMonths = max(1, round(durationDays / 30)). */
export function computeExpectedCycleGrossMinor(
  planPriceMinorText: string | null | undefined,
  planDurationDays: number | null | undefined,
  monthsCount: number,
): bigint {
  if (!planPriceMinorText) return 0n;
  const planPriceBig = parseSafeMinorBigInt(planPriceMinorText, 'plan_price_minor');
  if (planPriceBig <= 0n) return 0n;
  const durationDays = Math.max(1, Number(planDurationDays) || 30);
  const cycleMonths = BigInt(Math.max(1, Math.round(durationDays / 30)));
  const monthsBig = BigInt(Math.max(1, monthsCount));
  return (planPriceBig * monthsBig + cycleMonths / 2n) / cycleMonths;
}

/** Rejects tampered/underpaid monthly cycle payments below the authoritative plan price (allow max Rs 0.50/mo rounding). */
export function assertMonthlyCycleCoverage(params: {
  readonly collectionType?: ManagerCollectFeeWriteInput['collectionType'];
  readonly coveredCycleBig: bigint;
  readonly expectedCycleGrossBig: bigint;
  readonly monthsCount: number;
}): void {
  if (params.collectionType !== 'monthly' || params.expectedCycleGrossBig <= 0n) return;
  const maxRoundingTolerance =
    params.expectedCycleGrossBig > 1000n
      ? (50n * BigInt(Math.max(1, params.monthsCount)) > 500n ? 500n : 50n * BigInt(Math.max(1, params.monthsCount)))
      : 0n;
  if (params.coveredCycleBig + maxRoundingTolerance < params.expectedCycleGrossBig) {
    throw new ManagerFinanceCollectFeeValidationException(
      'Monthly collection amount is below the authoritative plan cycle fee; use partial collection for part payments',
    );
  }
}

/** Sums non-tuition, non-fine composite line items (e.g. locker_fee, reg_fee) excluded from monthly tuition coverage. */
export function computeNonFineNonTuitionCompositeMinor(
  compositeItems: ManagerCollectFeeWriteInput['compositeItems'],
): bigint {
  if (!compositeItems?.length) return 0n;
  let total = 0n;
  for (const item of compositeItems) {
    if (item.amountMinor <= 0) continue;
    const key = `${item.id} ${item.label} ${item.type ?? ''} ${item.category ?? ''}`;
    const isFine = item.id === 'late_fine' || /late.?fine|penalty|\bfine\b/i.test(key);
    const isTuition = item.id === 'seat_fee' || /\b(seat|tuition|monthly|plan|renewal)\b/i.test(key);
    if (!isFine && !isTuition) {
      total += BigInt(item.amountMinor);
    }
  }
  return total;
}

/** Returns total minor units for paid locker line items in compositeItems. */
export function getPaidLockerCompositeAmountMinor(
  compositeItems: ManagerCollectFeeWriteInput['compositeItems'],
): bigint {
  if (!compositeItems?.length) return 0n;
  let total = 0n;
  for (const item of compositeItems) {
    const key = `${item.id} ${item.label} ${item.type ?? ''} ${item.category ?? ''}`;
    if (/locker/i.test(key) && item.amountMinor > 0) {
      total += BigInt(item.amountMinor);
    }
  }
  return total;
}

/** Checks whether compositeItems includes a paid locker renewal line item. */
export function hasPaidLockerCompositeItem(
  compositeItems: ManagerCollectFeeWriteInput['compositeItems'],
): boolean {
  return getPaidLockerCompositeAmountMinor(compositeItems) > 0n;
}

/** Extends public.admin_lockers.expiry_date transactionally for direct locker cycles or paid-in-full composite locker renewals. */
export async function extendMemberLockerExpiryTx(
  manager: EntityManager,
  params: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly lockerId: string;
    readonly memberId: string;
    readonly businessDate: string;
    readonly fallbackPeriodEnd: string;
    readonly monthsCount: number;
    readonly addMonthsIfActive: boolean;
  },
): Promise<void> {
  await manager.query(
    `UPDATE public.admin_lockers
        SET expiry_date = CASE
              WHEN $7::boolean AND expiry_date IS NOT NULL AND expiry_date > $4::date
                THEN (expiry_date + make_interval(months => $6::int))::date
              ELSE GREATEST(COALESCE(expiry_date, $5::date), $5::date)
            END,
            revision = revision + 1, updated_at = NOW()
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid
        AND allotted_member_id = $8::uuid AND deleted_at IS NULL`,
    [
      params.libraryId,
      params.branchId,
      params.lockerId,
      params.businessDate,
      params.fallbackPeriodEnd,
      params.monthsCount,
      params.addMonthsIfActive,
      params.memberId,
    ],
  );
}
