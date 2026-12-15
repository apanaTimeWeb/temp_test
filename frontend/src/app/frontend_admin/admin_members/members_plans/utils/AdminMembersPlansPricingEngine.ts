import {
  DEFAULT_LIBRARY_PRICING_CONFIG,
  LIBRARY_PRICING_STORAGE_KEY,
} from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import type {
  BreakdownItem,
  CalculationInput,
  CalculationResult,
  DurationTierConfig,
  LibraryPricingConfig,
} from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { readBrowserStorageItem, writeBrowserStorageItem } from '@/lib/browserStorage';

export function getLibraryPricingConfig(): LibraryPricingConfig {
  const read = readBrowserStorageItem(LIBRARY_PRICING_STORAGE_KEY);
  if (read.available && read.value) {
    try {
      const parsed = JSON.parse(read.value) as LibraryPricingConfig;
      if (Array.isArray(parsed.shifts) && Array.isArray(parsed.durationTiers)) return parsed;
    } catch {
      // Fallback on corrupt payload
    }
  }
  return DEFAULT_LIBRARY_PRICING_CONFIG;
}

export function saveLibraryPricingConfig(config: LibraryPricingConfig): void {
  try {
    writeBrowserStorageItem(LIBRARY_PRICING_STORAGE_KEY, JSON.stringify(config));
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('library_pricing_updated', { detail: config }));
  } catch {
    // Storage quota or SSR fallback
  }
}

function resolveDurationTier(tiers: DurationTierConfig[], planDurationKey: string): DurationTierConfig | undefined {
  const key = planDurationKey.trim().toLowerCase();
  return tiers.find((t) => t.id.toLowerCase() === key || t.name.toLowerCase() === key) ?? tiers.find((t) => {
    if (key.includes('quarter') || key.startsWith('3')) return t.months === 3;
    if (key.includes('half') || key.startsWith('6')) return t.months === 6;
    if (key.includes('annual') || key.includes('year') || key.startsWith('12')) return t.months === 12;
    return key.startsWith('1') ? t.months === 1 : false;
  }) ?? tiers[0];
}

export function calculateAdmissionFee(input: CalculationInput, config: LibraryPricingConfig = getLibraryPricingConfig()): CalculationResult {
  const { selectedShifts, planDurationKey, floor, hasLocker, manualDiscount = 0 } = input;
  const monthlyBaseShiftFee = selectedShifts.includes('Full Day')
    ? (config.shifts.find((s) => s.id === 'Full Day')?.monthlyPrice ?? 1500)
    : selectedShifts.reduce((sum, id) => sum + (config.shifts.find((s) => s.id === id)?.monthlyPrice ?? 700), 0);

  const hasMultiShiftCombo = !selectedShifts.includes('Full Day') && selectedShifts.length > 1;
  const comboDiscountMonthly = hasMultiShiftCombo ? Math.round((monthlyBaseShiftFee * config.multiShiftDiscountPercent) / 100) : 0;
  const effectiveMonthlyShiftFee = Math.max(0, monthlyBaseShiftFee - comboDiscountMonthly);
  const monthlyLockerFee = hasLocker ? config.lockerMonthlyFee : 0;
  const monthlySeatSurcharge = floor === '3' ? config.reservedSeatMonthlyFee : 0;
  const totalMonthlyRate = effectiveMonthlyShiftFee + monthlyLockerFee + monthlySeatSurcharge;

  const tier = resolveDurationTier(config.durationTiers, planDurationKey);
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

  const breakdownCandidates: Array<[boolean, BreakdownItem]> = [
    [selectedShifts.length > 0, { label: `Shift Base Fee (${selectedShifts.join(' + ')}) × ${durationMonths} mo`, amount: monthlyBaseShiftFee * durationMonths }],
    [comboDiscountMonthly > 0, { label: `Multi-Shift Combo Discount (${config.multiShiftDiscountPercent}%)`, amount: comboDiscountMonthly * durationMonths, isNegative: true }],
    [monthlySeatSurcharge > 0, { label: `Reserved Cabin Desk Surcharge × ${durationMonths} mo`, amount: monthlySeatSurcharge * durationMonths }],
    [monthlyLockerFee > 0, { label: `Personal Locker Allotment × ${durationMonths} mo`, amount: monthlyLockerFee * durationMonths }],
    [registrationFeeAmount > 0, { label: 'One-Time Admission Registration Fee', amount: registrationFeeAmount }],
    [securityDepositAmount > 0, { label: 'Refundable Security Deposit (Locker/Seat)', amount: securityDepositAmount }],
    [tenureDiscountAmount > 0, { label: `Duration Saver Discount (${tenureDiscountPercent}% Off)`, amount: tenureDiscountAmount, isNegative: true }],
    [manualDiscountAmount > 0, { label: 'Manual / Coupon Discount', amount: manualDiscountAmount, isNegative: true }],
  ];
  const breakdown = breakdownCandidates.filter(([include]) => include).map(([, item]) => item);

  return {
    monthlyBaseShiftFee, comboDiscountMonthly, effectiveMonthlyShiftFee, monthlyLockerFee, monthlySeatSurcharge,
    totalMonthlyRate, durationMonths, durationLabel, grossTenureFee, tenureDiscountPercent, tenureDiscountAmount,
    registrationFeeAmount, securityDepositAmount, netBeforeManualDiscount, manualDiscountAmount, finalPayable, breakdown,
  };
}
