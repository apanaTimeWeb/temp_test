import type { BreakdownItem } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';

interface BuildAdmissionBreakdownInput {
  selectedShifts: string[];
  durationMonths: number;
  durationDays?: number;
  monthlyBaseShiftFee: number;
  shiftTotalOverride?: number;
  comboDiscountTotalOverride?: number;
  lockerTotalOverride?: number;
  seatSurchargeTotalOverride?: number;
  comboDiscountMonthly: number;
  multiShiftDiscountPercent: number;
  monthlySeatSurcharge: number;
  monthlyLockerFee: number;
  registrationFeeAmount: number;
  securityDepositAmount: number;
  tenureDiscountAmount: number;
  tenureDiscountPercent: number;
  manualDiscountAmount: number;
  planLabel?: string;
}

/** Builds an itemized fee breakdown list for admission calculation results. */
export function buildAdmissionBreakdown(input: BuildAdmissionBreakdownInput): BreakdownItem[] {
  const breakdown: BreakdownItem[] = [];
  const daysText = input.durationDays ? `${input.durationDays}d` : `${input.durationMonths} mo`;
  const shiftAmount = input.shiftTotalOverride ?? input.monthlyBaseShiftFee * input.durationMonths;
  const comboAmount = input.comboDiscountTotalOverride ?? input.comboDiscountMonthly * input.durationMonths;
  const seatAmount = input.seatSurchargeTotalOverride ?? input.monthlySeatSurcharge * input.durationMonths;
  const lockerAmount = input.lockerTotalOverride ?? input.monthlyLockerFee * input.durationMonths;
  if (input.selectedShifts.length > 0 || shiftAmount > 0) {
    const label = input.planLabel
      ? `Plan Fee (${input.planLabel} · ${daysText})`
      : `Shift Base Fee (${input.selectedShifts.join(' + ')}) × ${daysText}`;
    breakdown.push({ label, amount: Number(shiftAmount.toFixed(2)) });
  }
  if (comboAmount > 0) {
    breakdown.push({
      label: `Multi-Shift Combo Discount (${input.multiShiftDiscountPercent}%)`,
      amount: Number(comboAmount.toFixed(2)),
      isNegative: true,
    });
  }
  if (seatAmount > 0) {
    breakdown.push({
      label: `Reserved Cabin Desk Surcharge × ${daysText}`,
      amount: Number(seatAmount.toFixed(2)),
    });
  }
  if (lockerAmount > 0) {
    breakdown.push({
      label: `Personal Locker Allotment × ${daysText}`,
      amount: Number(lockerAmount.toFixed(2)),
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
