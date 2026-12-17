import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { DynamicPlanOption } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import type {
  CalculationResult,
  ShiftPriceConfig,
} from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { buildAdmissionBreakdown } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingBreakdown';
import { formatAdmissionInr } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import type { ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

/** Derives strictly live DB Combobox options and pricing breakdown from PostgreSQL options payload. */
export function buildLiveAdmissionDerivedData(params: {
  liveOptions: LiveAdmissionOptionsState;
  watchedFloor: string;
  watchedShift: string;
  selectedShifts: string[];
  watchedPlan: string;
  watchedSeat?: string;
  watchedLocker: string;
  manualDiscount: number;
  registrationFee: number;
  securityDeposit: number;
}): {
  floorOptions: ComboboxOption[];
  seatOptions: ComboboxOption[];
  lockerOptions: ComboboxOption[];
  referrerOptions: ComboboxOption[];
  liveShifts: ShiftPriceConfig[];
  planOptions: DynamicPlanOption[];
  calcResult: CalculationResult;
} {
  const { liveOptions, watchedFloor, selectedShifts, watchedPlan, watchedSeat = '', watchedLocker, manualDiscount, registrationFee, securityDeposit } = params;
  const pricingRules = liveOptions.pricingRules ?? null;

  const uniqueZones = Array.from(
    new Set(liveOptions.availableSeats.map((s) => (s.zoneLabel ?? '').trim()).filter(Boolean)),
  );
  const floorOptions: ComboboxOption[] = [
    { value: '', label: 'All Floors / Zones' },
    ...uniqueZones.map((zone) => ({ value: zone, label: zone })),
  ];

  const filteredSeats = watchedFloor
    ? liveOptions.availableSeats.filter((s) => (s.zoneLabel ?? '').trim() === watchedFloor)
    : liveOptions.availableSeats;
  const seatOptions: ComboboxOption[] = filteredSeats.map((seat) => ({
    value: seat.seatCode,
    label: seat.zoneLabel ? `${seat.seatCode} (${seat.zoneLabel})` : seat.seatCode,
    badge: 'Available',
  }));

  const lockerMonthlyFee = liveOptions.lockerPolicy
    ? Math.round(liveOptions.lockerPolicy.monthlyRentMinor / 100)
    : Math.max(0, Math.round(Number(pricingRules?.lockerMonthlyFee ?? 0) || 0));

  const lockerOptions: ComboboxOption[] = [
    { value: '', label: 'No Locker Required' },
    ...liveOptions.availableLockers.map((locker) => ({
      value: locker.lockerCode,
      label: locker.keyNumber ? `${locker.lockerCode} (Key ${locker.keyNumber})` : locker.lockerCode,
      badge: lockerMonthlyFee > 0 ? `${formatAdmissionInr(lockerMonthlyFee)}/mo` : 'Available',
    })),
  ];

  const referrerOptions: ComboboxOption[] = [
    { value: 'Direct Walk-in', label: 'Direct Walk-in / Self (No Referral)', badge: 'Default' },
    ...liveOptions.referrers.map((r) => ({
      value: r.memberCode,
      label: `${r.name} (${r.memberCode})`,
      badge: r.memberCode,
    })),
  ];

  const liveShifts: ShiftPriceConfig[] = liveOptions.shifts.map((s) => ({
    id: s.name,
    name: s.name,
    startTime: s.startTime,
    endTime: s.endTime,
    monthlyPrice: Math.round((s.monthlyPriceMinor ?? 0) / 100),
    hours: s.startTime && s.endTime ? `${s.startTime} – ${s.endTime}` : 'Branch Schedule',
    badge: s.capacity > 0 ? `${s.capacity} seats` : 'Open',
  }));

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
    effectiveShiftTenureRupees +
    monthlySeatSurcharge * durationMonths +
    monthlyLockerFee * durationMonths;
  const matchedDurationTier = pricingRules?.durationTiers.find((t) => t.months === durationMonths && t.discountPercent > 0);
  const tenureDiscountPercent = matchedDurationTier
    ? Math.min(100, Math.max(0, Number(matchedDurationTier.discountPercent) || 0))
    : 0;
  const tenureDiscountAmount =
    tenureDiscountPercent > 0 ? Math.round((netBeforeTenure * tenureDiscountPercent) / 100) : 0;
  const manualDiscountAmount = Math.max(0, manualDiscount);
  const finalPayable = Math.max(
    0,
    netBeforeTenure + Math.max(0, registrationFee) + Math.max(0, securityDeposit) - tenureDiscountAmount - manualDiscountAmount,
  );

  const breakdown = buildAdmissionBreakdown({
    selectedShifts,
    durationMonths,
    monthlyBaseShiftFee: dbPlanRupees > 0 ? Math.round(dbPlanRupees / durationMonths) : monthlyBaseShiftFee,
    comboDiscountMonthly: dbPlanRupees > 0 ? 0 : comboDiscountMonthly,
    multiShiftDiscountPercent: dbPlanRupees > 0 ? 0 : multiShiftDiscountPercent,
    monthlySeatSurcharge,
    monthlyLockerFee,
    registrationFeeAmount: Math.max(0, registrationFee),
    securityDepositAmount: Math.max(0, securityDeposit),
    tenureDiscountAmount,
    tenureDiscountPercent,
    manualDiscountAmount,
  });

  return {
    floorOptions,
    seatOptions,
    lockerOptions,
    referrerOptions,
    liveShifts,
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
      registrationFeeAmount: Math.max(0, registrationFee),
      securityDepositAmount: Math.max(0, securityDeposit),
      netBeforeManualDiscount: Math.max(0, netBeforeTenure - tenureDiscountAmount),
      manualDiscountAmount,
      finalPayable,
      breakdown,
    },
  };
}
