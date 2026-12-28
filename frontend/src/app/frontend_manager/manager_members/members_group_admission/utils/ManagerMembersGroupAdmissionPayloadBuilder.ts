import type {
  CreateManagerGroupAdmissionPayload,
  GroupAdmissionOptionsPayload,
} from '@/app/frontend_manager/manager_members/members_group_admission/api/manager_members_group_admission.api';
import type { GroupStudentEntry } from '@/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal';
import { parseGroupRupeesToMinor } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionMoney';

export interface GroupBatchSubmitMeta {
  coordinatorName?: string;
  coordinatorPhone?: string;
  planName?: string;
  paymentMode?: string;
  discountRupees?: number;
  amountPaidRupees?: number;
}

const VALID_PAYMENT_MODES = new Set(['CASH', 'UPI', 'CARD', 'BANK']);

/** Builds strict PostgreSQL group admission POST payload from live options and explicit batch metadata (zero silent fallbacks). */
export function buildGroupBatchPayload(
  opts: GroupAdmissionOptionsPayload | null | undefined,
  confirmedBatchName: string,
  students: GroupStudentEntry[],
  meta?: GroupBatchSubmitMeta,
): { ok: true; payload: CreateManagerGroupAdmissionPayload } | { ok: false; errorKey: 'OPTIONS_INSUFFICIENT' | 'CREATE_FAILED'; message: string } {
  const branchId = opts?.branchId || opts?.branches?.[0]?.id;
  const plans = opts?.plans ?? [];
  const shifts = opts?.shifts ?? [];
  const freeSeats = (opts?.availableSeats ?? opts?.seats ?? []).filter((s) => !s.status || s.status === 'FREE');
  const lockers = opts?.availableLockers ?? [];
  if (!branchId || plans.length === 0 || shifts.length === 0 || freeSeats.length < students.length) {
    return { ok: false, errorKey: 'OPTIONS_INSUFFICIENT', message: 'Live branch plans, shifts, or enough free seats are unavailable.' };
  }

  const coordinatorName = meta?.coordinatorName?.trim() ?? '';
  const coordinatorPhone = (meta?.coordinatorPhone ?? '').replace(/\D/g, '');
  if (coordinatorName.length < 2 || coordinatorPhone.length < 10) {
    return { ok: false, errorKey: 'CREATE_FAILED', message: 'Coordinator name and a valid 10-digit coordinator phone are required.' };
  }

  const planQuery = meta?.planName?.trim().toLowerCase() ?? '';
  const selectedPlan = planQuery
    ? plans.find((p) => p.name.toLowerCase() === planQuery || p.id.toLowerCase() === planQuery)
    : undefined;
  if (!selectedPlan) {
    return { ok: false, errorKey: 'CREATE_FAILED', message: 'Please select a valid membership plan for this batch.' };
  }

  const paymentMode = meta?.paymentMode?.trim().toUpperCase() ?? '';
  if (!VALID_PAYMENT_MODES.has(paymentMode)) {
    return { ok: false, errorKey: 'CREATE_FAILED', message: 'Please select a valid payment mode (Cash, UPI, Card, or Bank).' };
  }

  const planPriceMinor = Number(selectedPlan.priceMinor ?? selectedPlan.price_minor ?? 0);
  const usedSeatIds = new Set<string>();
  const resolvedSeats: Array<typeof freeSeats[number] | undefined> = Array(students.length).fill(undefined);
  const isAutoPref = (raw: string) => !raw || raw === 'any seat' || raw === 'any available seat';
  for (const pass of [0, 1]) {
    for (let i = 0; i < students.length; i += 1) {
      if (resolvedSeats[i]) continue;
      const pref = (students[i].seatPreference || '').trim().toLowerCase();
      if ((pass === 0) === isAutoPref(pref)) continue;
      const matched = pass === 0
        ? freeSeats.find((s) => !usedSeatIds.has(s.id) && (s.seatCode || s.seat_code || '').toLowerCase() === pref)
        : freeSeats.find((s) => !usedSeatIds.has(s.id));
      if (!matched) return { ok: false, errorKey: 'OPTIONS_INSUFFICIENT', message: `No unique free seat available for row ${i + 1} (${students[i].name}).` };
      usedSeatIds.add(matched.id);
      resolvedSeats[i] = matched;
    }
  }
  const members: CreateManagerGroupAdmissionPayload['members'] = [];
  let rowGrossMinorSum = 0;
  for (let i = 0; i < students.length; i += 1) {
    const st = students[i];
    const shiftQuery = (st.shift || '').trim().toLowerCase();
    const matchedShift = shiftQuery ? shifts.find((sh) => sh.name.toLowerCase() === shiftQuery || sh.id.toLowerCase() === shiftQuery) : undefined;
    if (!matchedShift) return { ok: false, errorKey: 'CREATE_FAILED', message: `Student row ${i + 1} (${st.name}) requires a valid active shift.` };
    const rowPlanQuery = (st.plan || '').trim().toLowerCase();
    const matchedRowPlan = rowPlanQuery
      ? plans.find((p) => p.name.toLowerCase() === rowPlanQuery || p.id.toLowerCase() === rowPlanQuery)
      : undefined;
    const effectiveRowPlan = matchedRowPlan ?? selectedPlan;
    rowGrossMinorSum += Math.max(0, Number(effectiveRowPlan.priceMinor ?? effectiveRowPlan.price_minor ?? planPriceMinor));
    const matchedSeat = resolvedSeats[i]!;
    const lockerPref = (st.lockerPreference || '').trim().toLowerCase();
    const matchedLocker = lockerPref ? lockers.find((l) => l.lockerCode.toLowerCase() === lockerPref || l.id.toLowerCase() === lockerPref) : undefined;
    if (lockerPref && !matchedLocker) {
      return { ok: false, errorKey: 'CREATE_FAILED', message: `Selected locker "${st.lockerPreference}" is not available for ${st.name}.` };
    }
    members.push({
      fullName: st.name.trim(), phone: st.phone.trim(),
      ...(st.email?.trim() ? { email: st.email.trim() } : {}),
      ...(matchedRowPlan ? { planId: matchedRowPlan.id } : {}),
      shiftId: matchedShift.id, seatId: matchedSeat.id,
      ...(matchedLocker ? { lockerId: matchedLocker.id } : {}),
      ...(st.gender ? { gender: st.gender } : {}),
      ...(st.dob?.trim() ? { dob: st.dob.trim() } : {}),
      ...(st.preparationFor?.trim() || st.college?.trim() ? { department: (st.preparationFor?.trim() || st.college?.trim() || '').slice(0, 80) } : {}),
      ...(st.address?.trim() ? { address: st.address.trim().slice(0, 255) } : {}),
      ...(st.bloodGroup?.trim() ? { bloodGroup: st.bloodGroup.trim().slice(0, 16) } : {}),
      ...(st.guardianName?.trim() ? { guardianName: st.guardianName.trim().slice(0, 120) } : {}),
      ...(st.guardianPhone?.trim() ? { parentPhone: st.guardianPhone.trim().slice(0, 10) } : {}),
      ...(st.paymentMode?.trim() && VALID_PAYMENT_MODES.has(st.paymentMode.trim().toUpperCase())
        ? { paymentMode: st.paymentMode.trim().toUpperCase() }
        : {}),
    });
  }

  const grossMinor = Math.max(0, rowGrossMinorSum);
  const discountMinor = Math.min(grossMinor, Math.max(0, parseGroupRupeesToMinor(meta?.discountRupees ?? 0)));
  const netMinor = Math.max(0, grossMinor - discountMinor);
  const amountPaidMinor = meta?.amountPaidRupees !== undefined && Number.isFinite(meta.amountPaidRupees)
    ? Math.min(netMinor, Math.max(0, parseGroupRupeesToMinor(meta.amountPaidRupees)))
    : netMinor;
  return {
    ok: true,
    payload: {
      branchId, groupName: confirmedBatchName, coordinatorName, coordinatorPhone, planId: selectedPlan.id,
      discountMinor, dueFeeMinor: Math.max(0, netMinor - amountPaidMinor), amountPaidMinor,
      paymentMode,
      members,
    },
  };
}
