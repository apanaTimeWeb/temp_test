import {
  MANUAL_DURATION_DEFAULT_DAYS,
  MANUAL_PLAN_VALUE,
  isShiftBoundAdmissionPlan,
} from '@/app/frontend_manager/manager_members/members_new_admission/constants/ManagerMembersNewAdmissionManualMode';
import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { DynamicPlanOption } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import type { CalculationResult, ShiftPriceConfig } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { buildAdmissionBreakdown } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingBreakdown';
import { resolveClientPlanShiftMinor } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionShiftRateHelper';

/** True only when seat code or zone explicitly designates a reserved/private cabin desk. */
export function isReservedCabinSeatOption(seatCode?: string | null, zoneLabel?: string | null): boolean {
  return /\b(cabin|reserved|private)\b/i.test(`${seatCode ?? ''} ${zoneLabel ?? ''}`);
}

/** Exact BigInt pro-rata helper matching BE computeAuthoritativeGrossMinor: (monthlyMinor * days + 15) / 30. */
function proRateMinor(monthlyMinor: bigint, days: bigint): bigint {
  return (monthlyMinor * days + 15n) / 30n;
}

/** Computes live plan options and fee breakdown from DB pricing rules with exact BE minor-unit parity. */
export function computeLiveAdmissionPricing(params: {
  liveOptions: LiveAdmissionOptionsState;
  liveShifts: ShiftPriceConfig[];
  selectedShifts: string[];
  watchedPlan: string;
  watchedSeat: string;
  watchedLocker: string;
  lockerMonthlyFee: number;
  durationDays?: number;
  manualDiscount: number;
  registrationFee: number;
  securityDeposit: number;
}): { planOptions: DynamicPlanOption[]; calcResult: CalculationResult } {
  const { liveOptions, liveShifts, selectedShifts, watchedPlan, watchedSeat, watchedLocker, lockerMonthlyFee, durationDays: rawManualDays, manualDiscount, registrationFee, securityDeposit } = params;
  const pricingRules = liveOptions.pricingRules ?? null;
  const monthlyLockerFee = Boolean(watchedLocker) ? lockerMonthlyFee : 0;
  const matchedSeatObj = watchedSeat
    ? liveOptions.availableSeats.find((s) => s.seatCode === watchedSeat || s.id === watchedSeat)
    : undefined;
  const isReservedCabin = matchedSeatObj
    ? isReservedCabinSeatOption(matchedSeatObj.seatCode, matchedSeatObj.zoneLabel)
    : isReservedCabinSeatOption(watchedSeat, null);
  const monthlySeatSurcharge =
    isReservedCabin && pricingRules && pricingRules.reservedSeatMonthlyFee > 0
      ? pricingRules.reservedSeatMonthlyFee
      : 0;

  const shiftByKey = (sName: string) => liveShifts.find((s) => s.id === sName || s.name === sName);
  const primaryShiftName = shiftByKey(selectedShifts[0] ?? '')?.name ?? selectedShifts[0];
  const primaryShiftMinor = BigInt(Math.round((shiftByKey(selectedShifts[0] ?? '')?.monthlyPrice ?? 0) * 100));
  const extraShiftMinor = selectedShifts.slice(1).reduce((acc, sName) => acc + BigInt(Math.round((shiftByKey(sName)?.monthlyPrice ?? 0) * 100)), 0n);
  const totalShiftMonthlyMinor = primaryShiftMinor + extraShiftMinor;
  const monthlyBaseShiftFee = Number(totalShiftMonthlyMinor) / 100;
  const multiShiftDiscountPercent =
    selectedShifts.length >= 2 && pricingRules && pricingRules.multiShiftDiscountPercent > 0
      ? Math.min(100, Math.max(0, Math.round(Number(pricingRules.multiShiftDiscountPercent) || 0)))
      : 0;

  const planOptions: DynamicPlanOption[] = liveOptions.plans.map((p) => {
    const days = Math.max(1, Math.trunc(p.durationDays || 30));
    const months = Math.max(1, Math.round(days / 30));
    const isAllCombo = String(p.shiftSelectionMode ?? 'ALL_SHIFTS').toUpperCase() === 'ALL_COMBO';
    const rawPlanMinor = isAllCombo
      ? (p.priceMinor ?? 0)
      : resolveClientPlanShiftMinor(p.priceMinor ?? 0, p.shiftRatesMinor, primaryShiftName);
    const planPrice = Number((rawPlanMinor / 100).toFixed(2));
    const baseAmount = planPrice > 0 ? planPrice : Number(proRateMinor(totalShiftMonthlyMinor, BigInt(days))) / 100;
    const lockerTotal = Number(proRateMinor(BigInt(Math.round(monthlyLockerFee * 100)), BigInt(days))) / 100;
    return { id: p.id, label: p.name, months, totalAmount: Number((baseAmount + lockerTotal).toFixed(2)), savingsText: p.durationLabel || `${days} days` };
  });

  const isManualMode = !watchedPlan || watchedPlan === MANUAL_PLAN_VALUE;
  const matchedPlan = isManualMode
    ? undefined
    : liveOptions.plans.find((p) => p.name === watchedPlan || p.id === watchedPlan);
  const activeDays = matchedPlan
    ? Math.max(1, Math.trunc(matchedPlan.durationDays || 30))
    : Math.min(730, Math.max(1, Math.trunc(rawManualDays || MANUAL_DURATION_DEFAULT_DAYS)));
  const activeDaysBig = BigInt(activeDays);
  const durationMonths = Number((activeDays / 30).toFixed(2));
  const isWholeMonths = activeDays >= 30 && activeDays % 30 === 0;
  const wholeMonths = isWholeMonths ? activeDays / 30 : 0;

  const isMatchedAllCombo = Boolean(matchedPlan && String(matchedPlan.shiftSelectionMode ?? 'ALL_SHIFTS').toUpperCase() === 'ALL_COMBO');
  const dbPlanMinor = matchedPlan
    ? BigInt(Math.round(
        isMatchedAllCombo
          ? (matchedPlan.priceMinor ?? 0)
          : resolveClientPlanShiftMinor(matchedPlan.priceMinor ?? 0, matchedPlan.shiftRatesMinor, primaryShiftName),
      ))
    : 0n;
  const hasDbPlanPrice = dbPlanMinor > 0n;
  const shiftBound = isShiftBoundAdmissionPlan(matchedPlan);

  let baseMinor: bigint;
  let shiftTenureMinor: bigint;
  let comboDiscountTotalMinor = 0n;
  let tenureDiscountPercent = 0;

  if (hasDbPlanPrice) {
    if (shiftBound) {
      // Shift-bound plan: flat authoritative offer price (no extra-shift double charge).
      shiftTenureMinor = dbPlanMinor;
      baseMinor = dbPlanMinor;
    } else {
      const extraTotalMinor = proRateMinor(extraShiftMinor, activeDaysBig);
      comboDiscountTotalMinor = multiShiftDiscountPercent > 0 ? (extraTotalMinor * BigInt(multiShiftDiscountPercent) + 50n) / 100n : 0n;
      shiftTenureMinor = dbPlanMinor + extraTotalMinor;
      baseMinor = shiftTenureMinor - comboDiscountTotalMinor;
    }
  } else {
    shiftTenureMinor = proRateMinor(totalShiftMonthlyMinor, activeDaysBig);
    comboDiscountTotalMinor = multiShiftDiscountPercent > 0 ? (shiftTenureMinor * BigInt(multiShiftDiscountPercent) + 50n) / 100n : 0n;
    baseMinor = shiftTenureMinor - comboDiscountTotalMinor;
    const tier = isWholeMonths
      ? pricingRules?.durationTiers.find((t) => t.months === wholeMonths && t.discountPercent > 0)
      : undefined;
    tenureDiscountPercent = tier ? Math.min(100, Math.max(0, Math.round(Number(tier.discountPercent) || 0))) : 0;
  }

  const lockerMinor = proRateMinor(BigInt(Math.round(monthlyLockerFee * 100)), activeDaysBig);
  const seatSurchargeMinor = proRateMinor(BigInt(Math.round(monthlySeatSurcharge * 100)), activeDaysBig);
  const netBeforeTenureMinor = baseMinor + lockerMinor + seatSurchargeMinor;
  const tenureDiscountMinor = tenureDiscountPercent > 0 ? ((netBeforeTenureMinor * BigInt(tenureDiscountPercent) + 5000n) / 10000n) * 100n : 0n;

  const regFee = Math.max(0, registrationFee);
  const secDep = Math.max(0, securityDeposit);
  const manualDiscountAmount = Math.max(0, manualDiscount);
  const grossTenureFee = Number((shiftTenureMinor + seatSurchargeMinor + lockerMinor)) / 100;
  const comboDiscountTotal = Number(comboDiscountTotalMinor) / 100;
  const comboDiscountMonthly = Number((comboDiscountTotal / Math.max(0.01, durationMonths)).toFixed(2));
  const effectiveMonthlyShiftFee = Number(((Number(baseMinor) / 100) / Math.max(0.01, durationMonths)).toFixed(2));
  const tenureDiscountAmount = Number(tenureDiscountMinor) / 100;
  const netBeforeTenure = Number(netBeforeTenureMinor) / 100;
  const finalPayable = Number(Math.max(0, netBeforeTenure + regFee - tenureDiscountAmount - manualDiscountAmount).toFixed(2));

  const breakdown = buildAdmissionBreakdown({
    selectedShifts,
    durationMonths,
    durationDays: activeDays,
    monthlyBaseShiftFee: Number(((Number(shiftTenureMinor) / 100) / Math.max(0.01, durationMonths)).toFixed(2)),
    shiftTotalOverride: Number(shiftTenureMinor) / 100,
    comboDiscountTotalOverride: comboDiscountTotal,
    lockerTotalOverride: Number(lockerMinor) / 100,
    seatSurchargeTotalOverride: Number(seatSurchargeMinor) / 100,
    comboDiscountMonthly,
    multiShiftDiscountPercent: shiftBound ? 0 : multiShiftDiscountPercent,
    monthlySeatSurcharge,
    monthlyLockerFee,
    registrationFeeAmount: regFee,
    securityDepositAmount: secDep,
    tenureDiscountAmount,
    tenureDiscountPercent,
    manualDiscountAmount,
    planLabel: matchedPlan?.name,
  });

  return {
    planOptions,
    calcResult: {
      monthlyBaseShiftFee, comboDiscountMonthly, effectiveMonthlyShiftFee, monthlyLockerFee, monthlySeatSurcharge,
      totalMonthlyRate: Number((effectiveMonthlyShiftFee + monthlySeatSurcharge + monthlyLockerFee).toFixed(2)),
      durationMonths, durationLabel: matchedPlan ? matchedPlan.name : `${activeDays} days (Manual)`,
      grossTenureFee, tenureDiscountPercent, tenureDiscountAmount,
      registrationFeeAmount: regFee, securityDepositAmount: secDep,
      netBeforeManualDiscount: Math.max(0, netBeforeTenure - tenureDiscountAmount),
      manualDiscountAmount, finalPayable, breakdown,
    },
  };
}
