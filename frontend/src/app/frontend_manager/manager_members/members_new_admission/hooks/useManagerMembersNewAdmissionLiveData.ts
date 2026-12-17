'use client';

import {
  fetchManagerNewAdmissionBranchInfo,
  fetchManagerNewAdmissionOptions,
  submitManagerNewAdmission,
  validateManagerNewAdmissionCoupon,
  type NewAdmissionCouponValidationPayload,
} from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.api';
import { MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_new_admission/api/manager_members_new_admission.query_keys';
import type { AdmittedStudentInfo } from '@/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_sections/ManagerMembersNewAdmissionSuccessBanner';
import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';
import type { ManagerMembersNewAdmissionTenantScope } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Tenant scope -> TanStack Query v5 branch-info + options queries -> idempotent POST mutation -> AdmittedStudentInfo. */

export interface LiveAdmissionOptionsState {
  plans: Array<{ id: string; name: string; priceMinor: number; durationDays: number; durationLabel: string }>;
  shifts: Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number; monthlyPriceMinor: number }>;
  availableSeats: Array<{ id: string; seatCode: string; zoneLabel?: string | null; shiftId?: string | null }>;
  availableLockers: Array<{ id: string; lockerCode: string; keyNumber?: string | null }>;
  referrers: Array<{ id: string; memberCode: string; name: string }>;
  lockerPolicy: { monthlyRentMinor: number; securityDepositMinor: number } | null;
  pricingRules?: {
    multiShiftDiscountPercent: number;
    durationTiers: Array<{ id: string; name: string; months: number; discountPercent: number }>;
    reservedSeatMonthlyFee: number;
    defaultRegistrationFee: number;
    defaultSecurityDeposit: number;
    lockerMonthlyFee: number;
  } | null;
}

const EMPTY_OPTIONS: LiveAdmissionOptionsState = {
  plans: [],
  shifts: [],
  availableSeats: [],
  availableLockers: [],
  referrers: [],
  lockerPolicy: null,
  pricingRules: null,
};

/** Manages live branch options via TanStack Query v5 and idempotent new-admission submission. */
export function useManagerMembersNewAdmissionLiveData(scope: ManagerMembersNewAdmissionTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_new_admission.errors');
  const queryClient = useQueryClient();
  const submitKeyRef = useRef<string | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const branchQuery = useQuery({
    queryKey: MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.branchInfo(tenantScope),
    queryFn: async () => {
      const res = await fetchManagerNewAdmissionBranchInfo();
      if (!res.success) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'new-admission-options-error' });
        throw new Error(msg);
      }
      return { branchId: res.data.branchId, branchName: res.data.branchName ?? '' };
    },
    staleTime: 60_000,
  });

  const liveBranchId = branchQuery.data?.branchId ?? '';
  const liveBranchName = branchQuery.data?.branchName ?? '';

  const optionsQuery = useQuery({
    queryKey: MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.options(tenantScope, liveBranchId),
    enabled: Boolean(liveBranchId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<LiveAdmissionOptionsState> => {
      const optRes = await fetchManagerNewAdmissionOptions(liveBranchId);
      if (!optRes.success) {
        const msg = optRes.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'new-admission-options-error' });
        throw new Error(msg);
      }
      return {
        plans: optRes.data.plans,
        shifts: optRes.data.shifts,
        availableSeats: optRes.data.availableSeats,
        availableLockers: optRes.data.availableLockers,
        referrers: optRes.data.referrers ?? [],
        lockerPolicy: optRes.data.lockerPolicy ?? null,
        pricingRules: optRes.data.pricingRules ?? null,
      };
    },
  });

  const liveOptions = optionsQuery.data ?? EMPTY_OPTIONS;

  const admitMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const key = submitKeyRef.current ?? createIdempotencyKey();
      submitKeyRef.current = key;
      const res = await submitManagerNewAdmission(payload, key);
      if (!res.success) {
        throw new Error(res.message || tErrors('SUBMIT_FAILED'));
      }
      return res.data;
    },
    onSuccess: async () => {
      submitKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('SUBMIT_FAILED'), {
        id: 'new-admission-submit-error',
      });
    },
  });

  const validateCoupon = useCallback(
    async (code: string, amountMinor: number): Promise<
      { success: true; data: NewAdmissionCouponValidationPayload; message: string } |
      { success: false; message: string }
    > => {
      if (!liveBranchId) {
        return { success: false, message: tErrors('OPTIONS_MISSING') };
      }
      const res = await validateManagerNewAdmissionCoupon({
        branchId: liveBranchId,
        code: code.trim().toUpperCase(),
        amountMinor: Math.max(0, Math.round(amountMinor)),
      });
      if (!res.success) {
        return { success: false, message: res.message || tErrors('SUBMIT_FAILED') };
      }
      return { success: true, data: res.data, message: res.message };
    },
    [liveBranchId, tErrors],
  );

  const submitLiveAdmission = useCallback(
    async (
      values: ManagerMembersNewAdmissionAdmissionFormValues,
      params: {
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
      },
    ): Promise<AdmittedStudentInfo | null> => {
      const shiftQuery = (params.selectedShifts[0] ?? values.shift ?? '').toLowerCase();
      const matchedShift = liveOptions.shifts.find((s) => s.name.toLowerCase().includes(shiftQuery) || shiftQuery.includes(s.name.toLowerCase())) ?? liveOptions.shifts[0];
      const cleanSeat = (values.seat ?? '').replace(/^S-0*/i, '').trim();
      const matchedSeat = liveOptions.availableSeats.find((s) => s.seatCode === values.seat || s.seatCode.replace(/^S-0*/i, '') === cleanSeat) ?? liveOptions.availableSeats[0];
      const planQuery = (values.plan ?? '').toLowerCase();
      const matchedPlan = liveOptions.plans.find((p) => p.name.toLowerCase().includes(planQuery) || planQuery.includes(p.name.toLowerCase())) ?? liveOptions.plans[0];
      const matchedLocker = values.locker ? liveOptions.availableLockers.find((l) => l.lockerCode === values.locker || l.id === values.locker) : undefined;

      if (!liveBranchId || !matchedShift?.id || !matchedSeat?.id || !matchedPlan?.id) {
        toast.error(tErrors('OPTIONS_MISSING'), { id: 'new-admission-options-missing' });
        return null;
      }

      submitKeyRef.current = createIdempotencyKey();
      const data = await admitMutation.mutateAsync({
        branchId: liveBranchId, fullName: values.fullName, phone: values.phone,
        email: values.email || undefined, gender: values.gender || undefined, dob: values.dob || undefined,
        address: values.address || undefined, parentPhone: values.parentPhone || undefined,
        department: values.preparationFor?.trim() || values.college?.trim() || undefined,
        shiftId: matchedShift.id, seatId: matchedSeat.id, lockerId: matchedLocker?.id || undefined, planId: matchedPlan.id,
        amountPaidMinor: Math.max(100, Math.round(params.amountPaidNum * 100)),
        dueFeeMinor: params.balanceDue > 0 ? Math.round(params.balanceDue * 100) : 0,
        securityDepositMinor: params.secDepositNum > 0 ? Math.round(params.secDepositNum * 100) : 0,
        paymentMode: values.paymentMode, paymentType: params.isPartial ? 'partial' : 'full',
        promiseDueDate: params.isPartial ? params.expectedDueDate : undefined,
        promiseRemarks: params.isPartial && values.promiseRemarks?.trim() ? values.promiseRemarks.trim() : undefined,
        referredBy: values.referredBy?.trim() || undefined,
        documents: values.documents && values.documents.length > 0 ? values.documents : undefined,
        enquiryId: params.enquiryId || undefined,
        couponId: params.couponId || undefined,
        couponCode: params.couponCode || undefined,
        discountMinor: params.discountMinor && params.discountMinor > 0 ? Math.round(params.discountMinor) : undefined,
      }).catch(() => null);

      if (!data) return null;
      const returnedSmartId = String(data.smartId ?? data.memberCode ?? data.id ?? '');
      return {
        fullName: values.fullName, phone: values.phone, smartId: returnedSmartId,
        seat: values.seat || 'General Study', shift: values.shift, plan: values.plan,
        paymentMode: values.paymentMode, amountPaid: values.amountPaid, totalPayable: String(params.finalPayable),
        balanceDue: String(params.balanceDue), isPartialPayment: params.isPartial,
        promiseDueDate: params.isPartial ? params.expectedDueDate : undefined,
        securityDeposit: params.secDepositNum > 0 ? String(params.secDepositNum) : undefined,
      };
    },
    [admitMutation, liveBranchId, liveOptions, tErrors],
  );

  return {
    liveBranchId,
    liveBranchName,
    liveOptions,
    validateCoupon,
    submitLiveAdmission,
    isOptionsLoading: branchQuery.isPending || optionsQuery.isPending,
    isOptionsError: branchQuery.isError || optionsQuery.isError,
    refetchOptions: () => Promise.all([branchQuery.refetch(), optionsQuery.refetch()]),
    isSubmitting: admitMutation.isPending,
  };
}
