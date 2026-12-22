import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { DynamicPlanOption } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import type {
  CalculationResult,
  ShiftPriceConfig,
} from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { buildAdmissionBreakdown } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingBreakdown';

/** Computes live plan options and fee breakdown from DB pricing rules. */
export function computeLiveAdmissionPricing(params: {
  liveOptions: LiveAdmissionOptionsState;
  liveShifts: ShiftPriceConfig[];
  selectedShifts: string[];
  watchedPlan: string;
  watchedSeat: string;
  watchedLocker: string;
  lockerMonthlyFee: number;
  manualDiscount: number;
  registrationFee: number;
  securityDeposit: number;
}): { planOptions: DynamicPlanOption[]; calcResult: CalculationResult } {
  const { liveOptions, liveShifts, selectedShifts, watchedPlan, watchedSeat, watchedLocker, lockerMonthlyFee, manualDiscount, registrationFee, securityDeposit } = params;
  const pricingRules = liveOptions.pricingRules ?? null;
  const monthlyLockerFee = Boolean(watchedLocker) ? lockerMonthlyFee : 0;
  const monthlySeatSurcharge =
    Boolean(watchedSeat) && pricingRules && pricingRules.reservedSeatMonthlyFee > 0
      ? Math.round(pricingRules.reservedSeatMonthlyFee)
      : 0;
  const monthlyBaseShiftFee = selectedShifts.reduce((acc, shiftName) => {
    const matched = liveShifts.find((s) => s.id === shiftName || s.name === shiftName);
    return acc + (matched?.monthlyPrice ?? 0);
  }, 0);
  const multiShiftDiscountPercent =
    selectedShifts.length >= 2 && pricingRules && pricingRules.multiShiftDiscountPercent > 0
      ? Math.min(100, Math.max(0, Number(pricingRules.multiShiftDiscountPercent) || 0))
      : 0;
  const comboDiscountMonthly =
    multiShiftDiscountPercent > 0 ? Math.round((monthlyBaseShiftFee * multiShiftDiscountPercent) / 100) : 0;
  const effectiveMonthlyShiftFee = Math.max(0, monthlyBaseShiftFee - comboDiscountMonthly);

  const planOptions: DynamicPlanOption[] = liveOptions.plans.map((p) => {
    const months = Math.max(1, Math.round((p.durationDays || 30) / 30));
    const planPrice = Math.round((p.priceMinor ?? 0) / 100);
    const baseAmount = planPrice > 0 ? planPrice : monthlyBaseShiftFee * months;
    return {
      id: p.id,
      label: p.name,
      months,
      totalAmount: baseAmount + monthlyLockerFee * months,
      savingsText: p.durationLabel || `${p.durationDays} days`,
    };
  });

  const matchedPlan = liveOptions.plans.find((p) => p.name === watchedPlan) ?? liveOptions.plans[0];
  const durationMonths = matchedPlan ? Math.max(1, Math.round((matchedPlan.durationDays || 30) / 30)) : 1;
  const dbPlanRupees = matchedPlan ? Math.round((matchedPlan.priceMinor ?? 0) / 100) : 0;
  const effectiveShiftTenureRupees = dbPlanRupees > 0 ? dbPlanRupees : effectiveMonthlyShiftFee * durationMonths;
  const grossTenureFee =
    (dbPlanRupees > 0 ? dbPlanRupees : monthlyBaseShiftFee * durationMonths) +
    monthlySeatSurcharge * durationMonths +
    monthlyLockerFee * durationMonths;
  const netBeforeTenure =
    effectiveShiftTenureRupees + monthlySeatSurcharge * durationMonths + monthlyLockerFee * durationMonths;
  const matchedDurationTier = pricingRules?.durationTiers.find((t) => t.months === durationMonths && t.discountPercent > 0);
  const tenureDiscountPercent = matchedDurationTier
    ? Math.min(100, Math.max(0, Number(matchedDurationTier.discountPercent) || 0))
    : 0;
  const tenureDiscountAmount =
    tenureDiscountPercent > 0 ? Math.round((netBeforeTenure * tenureDiscountPercent) / 100) : 0;
  const manualDiscountAmount = Math.max(0, manualDiscount);
  const regFee = Math.max(0, registrationFee);
  const secDep = Math.max(0, securityDeposit);
  const finalPayable = Math.max(0, netBeforeTenure + regFee + secDep - tenureDiscountAmount - manualDiscountAmount);

  const breakdown = buildAdmissionBreakdown({
    selectedShifts,
    durationMonths,
    monthlyBaseShiftFee: dbPlanRupees > 0 ? Math.round(dbPlanRupees / durationMonths) : monthlyBaseShiftFee,
    comboDiscountMonthly: dbPlanRupees > 0 ? 0 : comboDiscountMonthly,
    multiShiftDiscountPercent: dbPlanRupees > 0 ? 0 : multiShiftDiscountPercent,
    monthlySeatSurcharge,
    monthlyLockerFee,
    registrationFeeAmount: regFee,
    securityDepositAmount: secDep,
    tenureDiscountAmount,
    tenureDiscountPercent,
    manualDiscountAmount,
  });

  return {
    planOptions,
    calcResult: {
      monthlyBaseShiftFee,
      comboDiscountMonthly: dbPlanRupees > 0 ? 0 : comboDiscountMonthly,
      effectiveMonthlyShiftFee,
      monthlyLockerFee,
      monthlySeatSurcharge,
      totalMonthlyRate: effectiveMonthlyShiftFee + monthlySeatSurcharge + monthlyLockerFee,
      durationMonths,
      durationLabel: matchedPlan?.name ?? '',
      grossTenureFee,
      tenureDiscountPercent,
      tenureDiscountAmount,
      registrationFeeAmount: regFee,
      securityDepositAmount: secDep,
      netBeforeManualDiscount: Math.max(0, netBeforeTenure - tenureDiscountAmount),
      manualDiscountAmount,
      finalPayable,
      breakdown,
    },
  };
}
