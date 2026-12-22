import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';

export interface LiveAdmissionSubmitParams {
  selectedShifts: string[];
  finalPayable: number;
  amountPaidNum: number;
  balanceDue: number;
  isPartial: boolean;
  expectedDueDate: string;
  secDepositNum: number;
  enquiryId?: string;
  couponId?: string;
  couponCode?: string;
  discountMinor?: number;
}

/** Resolves live DB IDs and constructs the POST payload for new admission. */
export function buildLiveAdmissionPayload(
  liveBranchId: string,
  liveOptions: LiveAdmissionOptionsState,
  values: ManagerMembersNewAdmissionAdmissionFormValues,
  params: LiveAdmissionSubmitParams,
): Record<string, unknown> | null {
  const shiftQuery = (params.selectedShifts[0] ?? values.shift ?? '').toLowerCase();
  const matchedShift =
    liveOptions.shifts.find((s) => s.name.toLowerCase().includes(shiftQuery) || shiftQuery.includes(s.name.toLowerCase())) ??
    liveOptions.shifts[0];
  const cleanSeat = (values.seat ?? '').replace(/^S-0*/i, '').trim();
  const matchedSeat =
    liveOptions.availableSeats.find((s) => s.seatCode === values.seat || s.seatCode.replace(/^S-0*/i, '') === cleanSeat) ??
    liveOptions.availableSeats[0];
  const planQuery = (values.plan ?? '').toLowerCase();
  const matchedPlan =
    liveOptions.plans.find((p) => p.name.toLowerCase().includes(planQuery) || planQuery.includes(p.name.toLowerCase())) ??
    liveOptions.plans[0];
  const matchedLocker = values.locker
    ? liveOptions.availableLockers.find((l) => l.lockerCode === values.locker || l.id === values.locker)
    : undefined;

  if (!liveBranchId || !matchedShift?.id || !matchedSeat?.id || !matchedPlan?.id) return null;

  return {
    branchId: liveBranchId,
    fullName: values.fullName,
    phone: values.phone,
    email: values.email || undefined,
    gender: values.gender || undefined,
    dob: values.dob || undefined,
    address: values.address || undefined,
    parentPhone: values.parentPhone || undefined,
    department: values.preparationFor?.trim() || values.college?.trim() || undefined,
    shiftId: matchedShift.id,
    seatId: matchedSeat.id,
    lockerId: matchedLocker?.id || undefined,
    planId: matchedPlan.id,
    amountPaidMinor: Math.max(100, Math.round(params.amountPaidNum * 100)),
    dueFeeMinor: params.balanceDue > 0 ? Math.round(params.balanceDue * 100) : 0,
    securityDepositMinor: params.secDepositNum > 0 ? Math.round(params.secDepositNum * 100) : 0,
    paymentMode: values.paymentMode,
    paymentType: params.isPartial ? 'partial' : 'full',
    promiseDueDate: params.isPartial ? params.expectedDueDate : undefined,
    promiseRemarks: params.isPartial && values.promiseRemarks?.trim() ? values.promiseRemarks.trim() : undefined,
    referredBy: values.referredBy?.trim() || undefined,
    documents: values.documents && values.documents.length > 0 ? values.documents : undefined,
    enquiryId: params.enquiryId || undefined,
    couponId: params.couponId || undefined,
    couponCode: params.couponCode || undefined,
    discountMinor: params.discountMinor && params.discountMinor > 0 ? Math.round(params.discountMinor) : undefined,
  };
}
