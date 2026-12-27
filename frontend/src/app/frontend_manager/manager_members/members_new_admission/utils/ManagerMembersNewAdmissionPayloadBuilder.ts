import {
  MANUAL_PLAN_VALUE,
  parseAdmissionDurationDays,
} from '@/app/frontend_manager/manager_members/members_new_admission/constants/ManagerMembersNewAdmissionManualMode';
import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';
import { parseAdmissionRupeesToMinor } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionMoneyAndPhone';

export interface LiveAdmissionSubmitParams {
  selectedShifts: string[];
  finalPayable: number;
  amountPaidNum: number;
  balanceDue: number;
  isPartial: boolean;
  expectedDueDate: string;
  secDepositNum: number;
  registrationFeeNum?: number;
  manualDiscountNum?: number;
  enquiryId?: string;
  couponId?: string;
  couponCode?: string;
  discountMinor?: number;
}

/** Resolves exact live DB IDs (no silent [0] fallbacks) and constructs the POST payload for new admission. */
export function buildLiveAdmissionPayload(
  liveBranchId: string,
  liveOptions: LiveAdmissionOptionsState,
  values: ManagerMembersNewAdmissionAdmissionFormValues,
  params: LiveAdmissionSubmitParams,
): Record<string, unknown> | null {
  const shiftQueries = params.selectedShifts.length > 0 ? params.selectedShifts : values.shift ? [values.shift] : [];
  const matchedShifts = shiftQueries
    .map((q) => q.trim().toLowerCase())
    .filter(Boolean)
    .map((sq) => liveOptions.shifts.find((s) => s.name.toLowerCase() === sq || s.id.toLowerCase() === sq || s.name.toLowerCase().includes(sq) || sq.includes(s.name.toLowerCase())))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const uniqueShiftIds = Array.from(new Set(matchedShifts.map((s) => s.id)));
  const primaryShiftId = uniqueShiftIds[0];
  const additionalShiftIds = uniqueShiftIds.slice(1);

  const rawSeat = (values.seat ?? '').trim();
  const cleanSeat = rawSeat.replace(/^S-0*/i, '').trim();
  const matchedSeat = rawSeat
    ? liveOptions.availableSeats.find((s) => s.seatCode === rawSeat || s.id === rawSeat || s.seatCode.replace(/^S-0*/i, '') === cleanSeat)
    : undefined;
  const planQuery = (values.plan ?? '').trim();
  const isManualMode = !planQuery || planQuery === MANUAL_PLAN_VALUE;
  const planQueryLower = planQuery.toLowerCase();
  const matchedPlan = !isManualMode
    ? liveOptions.plans.find((p) => p.name.toLowerCase() === planQueryLower || p.id.toLowerCase() === planQueryLower || p.name.toLowerCase().includes(planQueryLower) || planQueryLower.includes(p.name.toLowerCase()))
    : undefined;
  const matchedLocker = values.locker
    ? liveOptions.availableLockers.find((l) => l.lockerCode === values.locker || l.id === values.locker)
    : undefined;

  if (!liveBranchId || !primaryShiftId || !matchedSeat?.id) return null;
  if (!isManualMode && !matchedPlan?.id) return null;
  if (values.locker && !matchedLocker?.id) return null;
  const durationDays = isManualMode ? parseAdmissionDurationDays(values.durationDays, 30) : undefined;

  const regFeeMinor = params.registrationFeeNum && params.registrationFeeNum > 0 ? parseAdmissionRupeesToMinor(params.registrationFeeNum) : 0;
  const defaultRegFeeMinor = parseAdmissionRupeesToMinor(Math.max(0, Number(liveOptions.pricingRules?.defaultRegistrationFee) || 0));
  const waiveRegistrationFee = defaultRegFeeMinor > 0 && regFeeMinor < defaultRegFeeMinor;
  const manualDiscMinor = params.manualDiscountNum && params.manualDiscountNum > 0 ? parseAdmissionRupeesToMinor(params.manualDiscountNum) : undefined;
  const feePaidMinor = Math.max(0, parseAdmissionRupeesToMinor(params.amountPaidNum));

  return {
    branchId: liveBranchId,
    fullName: values.fullName,
    phone: values.phone,
    email: values.email || undefined,
    gender: values.gender || undefined,
    dob: values.dob || undefined,
    address: values.address || undefined,
    parentName: values.parentName?.trim() || undefined,
    parentPhone: values.parentPhone || undefined,
    category: values.preparationFor?.trim() ? values.preparationFor.trim().slice(0, 64) : undefined,
    department: values.college?.trim() || values.preparationFor?.trim() || undefined,
    bloodGroup: values.bloodGroup?.trim() ? values.bloodGroup.trim().slice(0, 16) : undefined,
    medicalIssues: values.medicalIssues?.trim() ? values.medicalIssues.trim().slice(0, 500) : undefined,
    disability: values.disability?.trim() ? values.disability.trim().slice(0, 255) : undefined,
    remarks: values.remarks?.trim() || undefined,
    shiftId: primaryShiftId,
    additionalShiftIds: additionalShiftIds.length > 0 ? additionalShiftIds : undefined,
    seatId: matchedSeat.id,
    lockerId: matchedLocker?.id || undefined,
    planId: matchedPlan?.id || undefined,
    durationDays,
    amountPaidMinor: feePaidMinor,
    dueFeeMinor: params.balanceDue > 0 ? parseAdmissionRupeesToMinor(params.balanceDue) : 0,
    registrationFeeMinor: regFeeMinor > 0 ? regFeeMinor : undefined,
    ...(waiveRegistrationFee ? { waiveRegistrationFee: true } : {}),
    securityDepositMinor: params.secDepositNum > 0 ? parseAdmissionRupeesToMinor(params.secDepositNum) : 0,
    paymentMode: values.paymentMode,
    paymentType: params.isPartial ? 'partial' : 'full',
    promiseDueDate: params.isPartial && params.expectedDueDate ? params.expectedDueDate : undefined,
    promiseRemarks: params.isPartial && values.promiseRemarks?.trim() ? values.promiseRemarks.trim() : undefined,
    referredBy: values.referredBy?.trim() || undefined,
    documents: values.documents && values.documents.length > 0 ? values.documents : undefined,
    enquiryId: params.enquiryId || undefined,
    couponId: params.couponId || undefined,
    couponCode: params.couponCode || undefined,
    discountMinor: params.discountMinor && params.discountMinor > 0 ? Math.round(params.discountMinor) : undefined,
    manualDiscountMinor: manualDiscMinor,
  };
}
