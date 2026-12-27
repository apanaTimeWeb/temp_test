import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { DynamicPlanOption } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import type {
  CalculationResult,
  ShiftPriceConfig,
} from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { computeLiveAdmissionPricing } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionLivePricing';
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
  durationDays?: number;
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
  const { liveOptions, watchedFloor, selectedShifts, watchedPlan, watchedSeat = '', watchedLocker, durationDays, manualDiscount, registrationFee, securityDeposit } = params;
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

  const lockerMonthlyFee =
    liveOptions.lockerPolicy &&
    typeof liveOptions.lockerPolicy.monthlyRentMinor === 'number' &&
    Number.isFinite(liveOptions.lockerPolicy.monthlyRentMinor) &&
    liveOptions.lockerPolicy.monthlyRentMinor >= 0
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

  const { planOptions, calcResult } = computeLiveAdmissionPricing({
    liveOptions,
    liveShifts,
    selectedShifts,
    watchedPlan,
    watchedSeat,
    watchedLocker,
    lockerMonthlyFee,
    durationDays,
    manualDiscount,
    registrationFee,
    securityDeposit,
  });

  return { floorOptions, seatOptions, lockerOptions, referrerOptions, liveShifts, planOptions, calcResult };
}
