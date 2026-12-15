import type { BreakdownItem } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';

interface BuildAdmissionBreakdownInput {
  selectedShifts: string[];
  durationMonths: number;
  monthlyBaseShiftFee: number;
  comboDiscountMonthly: number;
  multiShiftDiscountPercent: number;
  monthlySeatSurcharge: number;
  monthlyLockerFee: number;
  registrationFeeAmount: number;
  securityDepositAmount: number;
  tenureDiscountAmount: number;
  tenureDiscountPercent: number;
  manualDiscountAmount: number;
}

/** Builds an itemized fee breakdown list for admission calculation results. */
export function buildAdmissionBreakdown(input: BuildAdmissionBreakdownInput): BreakdownItem[] {
  const breakdown: BreakdownItem[] = [];
  if (input.selectedShifts.length > 0) {
    breakdown.push({
      label: `Shift Base Fee (${input.selectedShifts.join(' + ')}) × ${input.durationMonths} mo`,
      amount: input.monthlyBaseShiftFee * input.durationMonths,
    });
  }
  if (input.comboDiscountMonthly > 0) {
    breakdown.push({
      label: `Multi-Shift Combo Discount (${input.multiShiftDiscountPercent}%)`,
      amount: input.comboDiscountMonthly * input.durationMonths,
      isNegative: true,
    });
  }
  if (input.monthlySeatSurcharge > 0) {
    breakdown.push({
      label: `Reserved Cabin Desk Surcharge × ${input.durationMonths} mo`,
      amount: input.monthlySeatSurcharge * input.durationMonths,
    });
  }
  if (input.monthlyLockerFee > 0) {
    breakdown.push({
      label: `Personal Locker Allotment × ${input.durationMonths} mo`,
      amount: input.monthlyLockerFee * input.durationMonths,
    });
  }
  if (input.registrationFeeAmount > 0) {
    breakdown.push({ label: 'One-Time Admission Registration Fee', amount: input.registrationFeeAmount });
  }
  if (input.securityDepositAmount > 0) {
    breakdown.push({ label: 'Refundable Security Deposit (Locker/Seat)', amount: input.securityDepositAmount });
  }
  if (input.tenureDiscountAmount > 0) {
    breakdown.push({
      label: `Duration Saver Discount (${input.tenureDiscountPercent}% Off)`,
      amount: input.tenureDiscountAmount,
      isNegative: true,
    });
  }
  if (input.manualDiscountAmount > 0) {
    breakdown.push({ label: 'Manual / Coupon Discount', amount: input.manualDiscountAmount, isNegative: true });
  }
  return breakdown;
}
