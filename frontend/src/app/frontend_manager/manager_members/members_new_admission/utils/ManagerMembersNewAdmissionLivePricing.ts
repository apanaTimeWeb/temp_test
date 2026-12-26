import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { DynamicPlanOption } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import type { CalculationResult, ShiftPriceConfig } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { buildAdmissionBreakdown } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingBreakdown';
import { resolveClientPlanShiftMinor } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionShiftRateHelper';

/** Computes live plan options and fee breakdown from DB pricing rules (security deposit kept separate from fee payable). */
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
  const monthlySeatSurcharge = Boolean(watchedSeat) && pricingRules && pricingRules.reservedSeatMonthlyFee > 0 ? Math.round(pricingRules.reservedSeatMonthlyFee) : 0;
  const monthlyBaseShiftFee = selectedShifts.reduce((acc, sName) => acc + (liveShifts.find((s) => s.id === sName || s.name === sName)?.monthlyPrice ?? 0), 0);
  const extraShiftMonthlyFee = selectedShifts.slice(1).reduce((acc, sName) => acc + (liveShifts.find((s) => s.id === sName || s.name === sName)?.monthlyPrice ?? 0), 0);
  const multiShiftDiscountPercent =
    selectedShifts.length >= 2 && pricingRules && pricingRules.multiShiftDiscountPercent > 0
      ? Math.min(100, Math.max(0, Number(pricingRules.multiShiftDiscountPercent) || 0))
      : 0;

  const planOptions: DynamicPlanOption[] = liveOptions.plans.map((p) => {
    const months = Math.max(1, Math.round((p.durationDays || 30) / 30));
    const planPrice = Number((resolveClientPlanShiftMinor(p.priceMinor ?? 0, p.shiftRatesMinor, selectedShifts[0]) / 100).toFixed(2));
    const baseAmount = planPrice > 0 ? planPrice : monthlyBaseShiftFee * months;
    return { id: p.id, label: p.name, months, totalAmount: Number((baseAmount + monthlyLockerFee * months).toFixed(2)), savingsText: p.durationLabel || `${p.durationDays} days` };
  });

  const matchedPlan = liveOptions.plans.find((p) => p.name === watchedPlan) ?? liveOptions.plans[0];
  const durationMonths = matchedPlan ? Math.max(1, Math.round((matchedPlan.durationDays || 30) / 30)) : 1;
  const dbPlanRupees = matchedPlan
    ? Number((resolveClientPlanShiftMinor(matchedPlan.priceMinor ?? 0, matchedPlan.shiftRatesMinor, selectedShifts[0]) / 100).toFixed(2))
    : 0;
  const hasDbPlanPrice = dbPlanRupees > 0;
  const comboDiscountMonthly = !hasDbPlanPrice && multiShiftDiscountPercent > 0 ? Math.round((monthlyBaseShiftFee * multiShiftDiscountPercent) / 100) : 0;
  const effectiveMonthlyShiftFee = hasDbPlanPrice
    ? Number((dbPlanRupees / durationMonths + extraShiftMonthlyFee).toFixed(2))
    : Math.max(0, monthlyBaseShiftFee - comboDiscountMonthly);

  const shiftTenureRupees = hasDbPlanPrice ? dbPlanRupees + extraShiftMonthlyFee * durationMonths : monthlyBaseShiftFee * durationMonths;
  const effectiveShiftTenureRupees = hasDbPlanPrice ? shiftTenureRupees : effectiveMonthlyShiftFee * durationMonths;
  const grossTenureFee = Number((shiftTenureRupees + monthlySeatSurcharge * durationMonths + monthlyLockerFee * durationMonths).toFixed(2));
  const netBeforeTenure = Number((effectiveShiftTenureRupees + monthlySeatSurcharge * durationMonths + monthlyLockerFee * durationMonths).toFixed(2));

  // Avoid double-discounting fixed DB plans; apply duration tier only when pricing is shift-derived.
  const matchedDurationTier = !hasDbPlanPrice ? pricingRules?.durationTiers.find((t) => t.months === durationMonths && t.discountPercent > 0) : undefined;
  const tenureDiscountPercent = matchedDurationTier ? Math.min(100, Math.max(0, Number(matchedDurationTier.discountPercent) || 0)) : 0;
  const tenureDiscountAmount = tenureDiscountPercent > 0 ? Math.round((netBeforeTenure * tenureDiscountPercent) / 100) : 0;
  const manualDiscountAmount = Math.max(0, manualDiscount);
  const regFee = Math.max(0, registrationFee);
  const secDep = Math.max(0, securityDeposit);
  // Security deposit is a refundable liability tracked separately from fee payable (never booked as fee revenue).
  const finalPayable = Number(Math.max(0, netBeforeTenure + regFee - tenureDiscountAmount - manualDiscountAmount).toFixed(2));

  const breakdown = buildAdmissionBreakdown({
    selectedShifts, durationMonths,
    monthlyBaseShiftFee: hasDbPlanPrice ? Number((shiftTenureRupees / durationMonths).toFixed(2)) : monthlyBaseShiftFee,
    comboDiscountMonthly, multiShiftDiscountPercent: hasDbPlanPrice ? 0 : multiShiftDiscountPercent,
    monthlySeatSurcharge, monthlyLockerFee, registrationFeeAmount: regFee, securityDepositAmount: secDep,
    tenureDiscountAmount, tenureDiscountPercent, manualDiscountAmount,
  });

  return {
    planOptions,
    calcResult: {
      monthlyBaseShiftFee, comboDiscountMonthly, effectiveMonthlyShiftFee, monthlyLockerFee, monthlySeatSurcharge,
      totalMonthlyRate: Number((effectiveMonthlyShiftFee + monthlySeatSurcharge + monthlyLockerFee).toFixed(2)),
      durationMonths, durationLabel: matchedPlan?.name ?? '', grossTenureFee, tenureDiscountPercent, tenureDiscountAmount,
      registrationFeeAmount: regFee, securityDepositAmount: secDep,
      netBeforeManualDiscount: Math.max(0, netBeforeTenure - tenureDiscountAmount),
      manualDiscountAmount, finalPayable, breakdown,
    },
  };
}
