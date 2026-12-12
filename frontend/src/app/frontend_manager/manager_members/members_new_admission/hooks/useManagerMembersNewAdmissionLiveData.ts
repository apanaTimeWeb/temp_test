'use client';

import {
  fetchManagerNewAdmissionBranchInfo,
  fetchManagerNewAdmissionOptions,
  submitManagerNewAdmission,
} from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import type { AdmittedStudentInfo } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionSuccessBanner';
import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export interface LiveAdmissionOptionsState {
  plans: Array<{ id: string; name: string; priceMinor: number; durationDays: number }>;
  shifts: Array<{ id: string; name: string }>;
  availableSeats: Array<{ id: string; seatCode: string }>;
  availableLockers: Array<{ id: string; lockerCode: string }>;
}

const EMPTY_OPTIONS: LiveAdmissionOptionsState = {
  plans: [],
  shifts: [],
  availableSeats: [],
  availableLockers: [],
};

/** Manages live branch options loading and idempotent new-admission submission. */
export function useManagerMembersNewAdmissionLiveData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [liveBranchId, setLiveBranchId] = useState<string>('');
  const [liveOptions, setLiveOptions] = useState<LiveAdmissionOptionsState>(EMPTY_OPTIONS);

  const loadOptions = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerNewAdmissionBranchInfo();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load branch info', { id: 'new-admission-options-error' });
        return;
      }
      const branchObj = (res.data && typeof res.data === 'object' ? res.data : res) as { branchId?: string };
      const bId = branchObj?.branchId;
      if (!bId) return;
      setLiveBranchId(bId);
      const optRes = await fetchManagerNewAdmissionOptions(bId);
      if (isActive && !isActive()) return;
      if (!optRes.success) {
        toast.error(optRes.message || 'Failed to load admission options', { id: 'new-admission-options-error' });
        return;
      }
      const optData = (optRes.data && typeof optRes.data === 'object' ? optRes.data : optRes) as Partial<LiveAdmissionOptionsState>;
      setLiveOptions({
        plans: optData.plans ?? [],
        shifts: optData.shifts ?? [],
        availableSeats: optData.availableSeats ?? [],
        availableLockers: optData.availableLockers ?? [],
      });
    } catch (err) {
      if (isActive && !isActive()) return;
      toast.error(err instanceof Error ? err.message : 'Failed to load admission options', {
        id: 'new-admission-options-error',
      });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void loadOptions(() => active);
    return () => { active = false; };
  }, [isDemoMode, loadOptions]);

  const submitLiveAdmission = useCallback(
    async (
      values: ManagerMembersNewAdmissionAdmissionFormValues,
      params: { selectedShifts: string[]; finalPayable: number; amountPaidNum: number; balanceDue: number; isPartial: boolean; expectedDueDate: string; secDepositNum: number; enquiryId?: string },
    ): Promise<AdmittedStudentInfo | null> => {
      const shiftQuery = (params.selectedShifts[0] ?? values.shift ?? '').toLowerCase();
      const matchedShift = liveOptions.shifts.find((s) => s.name.toLowerCase().includes(shiftQuery) || shiftQuery.includes(s.name.toLowerCase())) ?? liveOptions.shifts[0];
      const cleanSeat = (values.seat ?? '').replace(/^S-0*/i, '').trim();
      const matchedSeat = liveOptions.availableSeats.find((s) => s.seatCode === values.seat || s.seatCode.replace(/^S-0*/i, '') === cleanSeat) ?? liveOptions.availableSeats[0];
      const planQuery = (values.plan ?? '').toLowerCase();
      const matchedPlan = liveOptions.plans.find((p) => p.name.toLowerCase().includes(planQuery) || planQuery.includes(p.name.toLowerCase())) ?? liveOptions.plans[0];
      const matchedLocker = values.locker ? liveOptions.availableLockers.find((l) => l.lockerCode === values.locker || l.id === values.locker) : undefined;

      if (!liveBranchId || !matchedShift?.id || !matchedSeat?.id || !matchedPlan?.id) {
        toast.error('Branch, shift, available seat, or plan options are missing for this branch.', { id: 'new-admission-options-missing' });
        return null;
      }

      try {
        const res = await submitManagerNewAdmission(
          {
            branchId: liveBranchId, fullName: values.fullName, phone: values.phone,
            email: values.email || undefined, gender: values.gender || undefined, dob: values.dob || undefined,
            address: values.address || undefined, parentPhone: values.parentPhone || undefined,
            shiftId: matchedShift.id, seatId: matchedSeat.id, lockerId: matchedLocker?.id || undefined, planId: matchedPlan.id,
            amountPaidMinor: Math.max(100, Math.round(params.amountPaidNum * 100)),
            dueFeeMinor: params.balanceDue > 0 ? Math.round(params.balanceDue * 100) : 0,
            paymentMode: values.paymentMode, paymentType: params.isPartial ? 'partial' : 'full',
            promiseDueDate: params.isPartial ? params.expectedDueDate : undefined, enquiryId: params.enquiryId || undefined,
          },
          createIdempotencyKey(),
        );
        if (!res.success) {
          toast.error(res.message || 'Failed to register new admission', { id: 'new-admission-submit-error' });
          return null;
        }
        const returnedSmartId = res.data && typeof res.data === 'object' && 'smartId' in res.data
          ? String((res.data as Record<string, unknown>).smartId || `LIB-${Date.now().toString().slice(-4)}`)
          : `LIB-${Date.now().toString().slice(-4)}`;
        void loadOptions();
        return {
          fullName: values.fullName, phone: values.phone, smartId: returnedSmartId,
          seat: values.seat || 'General Study', shift: values.shift, plan: values.plan,
          paymentMode: values.paymentMode, amountPaid: values.amountPaid, totalPayable: String(params.finalPayable),
          balanceDue: String(params.balanceDue), isPartialPayment: params.isPartial,
          promiseDueDate: params.isPartial ? params.expectedDueDate : undefined,
          securityDeposit: params.secDepositNum > 0 ? String(params.secDepositNum) : undefined,
        };
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to register new admission', { id: 'new-admission-submit-error' });
        return null;
      }
    },
    [liveBranchId, liveOptions, loadOptions],
  );

  return { isDemoMode, liveOptions, submitLiveAdmission };
}
