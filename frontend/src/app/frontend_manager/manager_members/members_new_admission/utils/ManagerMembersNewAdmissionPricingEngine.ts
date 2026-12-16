/** Computes multi-shift rates, tenure discounts, add-on fees, and itemized admission invoices. */
import type {
  CalculationInput,
  CalculationResult,
  LibraryPricingConfig,
} from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { buildAdmissionBreakdown } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingBreakdown';
import { getLibraryPricingConfig } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingStorage';

export function calculateAdmissionFee(
  input: CalculationInput,
  config: LibraryPricingConfig = getLibraryPricingConfig()
): CalculationResult {
  const { selectedShifts, planDurationKey, floor, hasLocker, manualDiscount = 0 } = input;

  let monthlyBaseShiftFee = 0;
  if (selectedShifts.includes('Full Day')) {
    monthlyBaseShiftFee = config.shifts.find((s) => s.id === 'Full Day')?.monthlyPrice ?? 1500;
  } else {
    for (const shiftId of selectedShifts) {
      monthlyBaseShiftFee += config.shifts.find((s) => s.id === shiftId)?.monthlyPrice ?? 700;
    }
  }

  const hasMultiShiftCombo = !selectedShifts.includes('Full Day') && selectedShifts.length > 1;
  const comboDiscountMonthly = hasMultiShiftCombo
    ? Math.round((monthlyBaseShiftFee * config.multiShiftDiscountPercent) / 100)
    : 0;
  const effectiveMonthlyShiftFee = Math.max(0, monthlyBaseShiftFee - comboDiscountMonthly);
  const monthlyLockerFee = hasLocker ? config.lockerMonthlyFee : 0;
  const monthlySeatSurcharge = floor === '3' ? config.reservedSeatMonthlyFee : 0;
  const totalMonthlyRate = effectiveMonthlyShiftFee + monthlyLockerFee + monthlySeatSurcharge;

  const normalizedKey = planDurationKey.trim().toLowerCase();
  const tier =
    config.durationTiers.find((t) => t.id.toLowerCase() === normalizedKey || t.name.toLowerCase() === normalizedKey) ??
    config.durationTiers.find((t) => {
      if (normalizedKey.includes('quarter') || normalizedKey.startsWith('3')) return t.months === 3;
      if (normalizedKey.includes('half') || normalizedKey.startsWith('6')) return t.months === 6;
      if (normalizedKey.includes('annual') || normalizedKey.includes('year') || normalizedKey.startsWith('12')) return t.months === 12;
      return normalizedKey.startsWith('1') && t.months === 1;
    }) ??
    config.durationTiers[0];

  const durationMonths = tier?.months ?? 1;
  const durationLabel = tier?.name ?? '1 Month (Monthly)';
  const tenureDiscountPercent = tier?.discountPercent ?? 0;
  const grossTenureFee = totalMonthlyRate * durationMonths;
  const tenureDiscountAmount = tenureDiscountPercent > 0 ? Math.round((grossTenureFee * tenureDiscountPercent) / 100) : 0;
  const netBeforeManualDiscount = Math.max(0, grossTenureFee - tenureDiscountAmount);
  const registrationFeeAmount = Math.max(0, input.registrationFee ?? 0);
  const securityDepositAmount = Math.max(0, input.securityDeposit ?? 0);
  const manualDiscountAmount = Math.max(0, manualDiscount);
  const finalPayable = Math.max(0, netBeforeManualDiscount + registrationFeeAmount + securityDepositAmount - manualDiscountAmount);

  const breakdown = buildAdmissionBreakdown({
    selectedShifts, durationMonths, monthlyBaseShiftFee, comboDiscountMonthly,
    multiShiftDiscountPercent: config.multiShiftDiscountPercent, monthlySeatSurcharge, monthlyLockerFee,
    registrationFeeAmount, securityDepositAmount, tenureDiscountAmount, tenureDiscountPercent, manualDiscountAmount,
  });

  return {
    monthlyBaseShiftFee, comboDiscountMonthly, effectiveMonthlyShiftFee, monthlyLockerFee,
    monthlySeatSurcharge, totalMonthlyRate, durationMonths, durationLabel, grossTenureFee,
    tenureDiscountPercent, tenureDiscountAmount, registrationFeeAmount, securityDepositAmount,
    netBeforeManualDiscount, manualDiscountAmount, finalPayable, breakdown,
  };
}
