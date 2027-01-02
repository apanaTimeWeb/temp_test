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
import { buildLiveAdmissionPayload, type LiveAdmissionSubmitParams } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPayloadBuilder';
import {
  extractSafeAdmissionServerError,
  nextAdmissionIdempotencyKey,
  resolveAdmissionErrorKey,
} from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export interface LiveAdmissionOptionsState {
  plans: Array<{
    id: string;
    name: string;
    priceMinor: number;
    comparePriceMinor?: number | null;
    durationDays: number;
    durationLabel: string;
    shiftRatesMinor?: Record<string, number> | null;
    applicableShiftIds?: string[];
    shiftSelectionMode?: 'ALL_SHIFTS' | 'ANY_ONE' | 'ALL_COMBO' | 'ANY_SUBSET';
  }>;
  shifts: Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number; monthlyPriceMinor: number }>;
  availableSeats: Array<{ id: string; seatCode: string; zoneLabel?: string | null; shiftId?: string | null; occupiedShiftIds?: string[] }>;
  availableLockers: Array<{ id: string; lockerCode: string; keyNumber?: string | null; monthlyRentMinor?: string | null }>;
  referrers: Array<{ id: string; memberCode: string; name: string }>;
  lockerPolicy: { monthlyRentMinor: number; securityDepositMinor: number } | null;
  pricingRules?: { multiShiftDiscountPercent: number; durationTiers: Array<{ id: string; name: string; months: number; discountPercent: number }>; reservedSeatMonthlyFee: number; defaultRegistrationFee: number; defaultSecurityDeposit: number; lockerMonthlyFee: number } | null;
}
const EMPTY_OPTIONS: LiveAdmissionOptionsState = { plans: [], shifts: [], availableSeats: [], availableLockers: [], referrers: [], lockerPolicy: null, pricingRules: null };

/** DATA FLOW: Tenant scope -> TanStack Query v5 branch-info + options queries -> retry-safe POST mutation. */
export function useManagerMembersNewAdmissionLiveData(scope: ManagerMembersNewAdmissionTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_new_admission.errors');
  const queryClient = useQueryClient();
  const submitKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const tenantScope = useMemo(() => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }), [scope.tenantId, scope.branchId, scope.userId]);

  const branchQuery = useQuery({
    queryKey: MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.branchInfo(tenantScope),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await fetchManagerNewAdmissionBranchInfo();
      if (!res.success) {
        logger.warn('Failed to load branch context', { status: res.statusCode, code: res.errorCode });
        toast.error(tErrors(resolveAdmissionErrorKey(res.statusCode, res.errorCode, 'LOAD_FAILED')), { id: 'new-admission-options-error' });
        throw Object.assign(new Error('LOAD_FAILED'), { status: res.statusCode, code: res.errorCode });
      }
      return { branchId: res.data.branchId, branchName: res.data.branchName ?? '' };
    },
  });

  const liveBranchId = branchQuery.data?.branchId ?? '';
  const liveBranchName = branchQuery.data?.branchName ?? '';

  const optionsQuery = useQuery({
    queryKey: MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.options(tenantScope, liveBranchId),
    enabled: Boolean(liveBranchId),
    staleTime: 30_000,
    queryFn: async (): Promise<LiveAdmissionOptionsState> => {
      const optRes = await fetchManagerNewAdmissionOptions(liveBranchId);
      if (!optRes.success) {
        logger.warn('Failed to load admission options', { status: optRes.statusCode, code: optRes.errorCode });
        toast.error(tErrors(resolveAdmissionErrorKey(optRes.statusCode, optRes.errorCode, 'LOAD_FAILED')), { id: 'new-admission-options-error' });
        throw Object.assign(new Error('LOAD_FAILED'), { status: optRes.statusCode, code: optRes.errorCode });
      }
      return {
        plans: optRes.data.plans.map((p) => ({
          ...p,
          comparePriceMinor: p.comparePriceMinor ?? null,
          shiftRatesMinor: p.shiftRatesMinor ?? null,
          applicableShiftIds: Array.isArray(p.applicableShiftIds) ? p.applicableShiftIds : [],
          shiftSelectionMode: p.shiftSelectionMode ?? 'ALL_SHIFTS',
        })), shifts: optRes.data.shifts, availableSeats: optRes.data.availableSeats,
        availableLockers: optRes.data.availableLockers, referrers: optRes.data.referrers ?? [],
        lockerPolicy: optRes.data.lockerPolicy ?? null, pricingRules: optRes.data.pricingRules ?? null,
      };
    },
  });

  const liveOptions = optionsQuery.data ?? EMPTY_OPTIONS;

  const admitMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await submitManagerNewAdmission(payload, nextAdmissionIdempotencyKey(submitKeyRef, JSON.stringify(payload), createIdempotencyKey));
      if (!res.success) {
        const detail = extractSafeAdmissionServerError(res);
        throw Object.assign(new Error(detail ?? 'SUBMIT_FAILED'), { status: res.statusCode, code: res.errorCode, safeDetail: detail });
      }
      return res.data;
    },
    onSuccess: async () => {
      submitKeyRef.current = null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.all(tenantScope) }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'members', 'directory'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'members', 'enquiries'] }),
      ]);
    },
    onError: (err) => {
      const status = typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number' ? err.status : undefined;
      const code = typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string' ? err.code : undefined;
      const safeDetail = typeof err === 'object' && err !== null && 'safeDetail' in err && typeof err.safeDetail === 'string' ? err.safeDetail : undefined;
      logger.warn('Failed to submit new admission', { status, code });
      const errKey = resolveAdmissionErrorKey(status, code, 'SUBMIT_FAILED');
      const displayMsg = safeDetail && (status === StatusCodes.BAD_REQUEST || status === StatusCodes.CONFLICT || errKey === 'VALIDATION_FAILED' || errKey === 'CONFLICT')
        ? safeDetail
        : tErrors(errKey);
      toast.error(displayMsg, { id: 'new-admission-submit-error' });
    },
  });

  const validateCoupon = useCallback(
    async (code: string, amountMinor: number): Promise<
      { success: true; data: NewAdmissionCouponValidationPayload; message: string } | { success: false; message: string }
    > => {
      if (!liveBranchId) return { success: false, message: tErrors('OPTIONS_MISSING') };
      try {
        const res = await validateManagerNewAdmissionCoupon({ branchId: liveBranchId, code: code.trim().toUpperCase(), amountMinor: Math.max(0, Math.round(amountMinor)) });
        if (!res.success) {
          logger.warn('Coupon validation failed', { status: res.statusCode, code: res.errorCode });
          const safeDetail = extractSafeAdmissionServerError(res);
          return { success: false, message: safeDetail ?? tErrors(resolveAdmissionErrorKey(res.statusCode, res.errorCode, 'SUBMIT_FAILED')) };
        }
        return { success: true, data: res.data, message: `Coupon ${res.data.code} validated.` };
      } catch (err) {
        const status = typeof err === 'object' && err !== null && 'statusCode' in err && typeof err.statusCode === 'number'
          ? err.statusCode
          : typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
            ? err.status
            : undefined;
        const errorCode = typeof err === 'object' && err !== null && 'errorCode' in err && typeof err.errorCode === 'string'
          ? err.errorCode
          : typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string'
            ? err.code
            : undefined;
        logger.warn('Coupon validation request threw', { status, errorCode });
        return { success: false, message: tErrors(resolveAdmissionErrorKey(status, errorCode, 'SUBMIT_FAILED')) };
      }
    },
    [liveBranchId, tErrors],
  );

  const submitLiveAdmission = useCallback(
    async (values: ManagerMembersNewAdmissionAdmissionFormValues, params: LiveAdmissionSubmitParams): Promise<AdmittedStudentInfo | null> => {
      const payload = buildLiveAdmissionPayload(liveBranchId, liveOptions, values, params);
      if (!payload) { toast.error(tErrors('OPTIONS_MISSING'), { id: 'new-admission-options-missing' }); return null; }
      try {
        const data = await admitMutation.mutateAsync(payload);
        return {
          memberId: String(data.id ?? ''),
          fullName: values.fullName, phone: values.phone, smartId: String(data.smartId ?? data.memberCode ?? data.id ?? ''),
          seat: values.seat || 'General Study', shift: values.shift, plan: values.plan || '__MANUAL__', paymentMode: values.paymentMode,
          amountPaid: String(params.amountPaidNum), totalPayable: String(params.finalPayable), balanceDue: String(params.balanceDue),
          isPartialPayment: params.isPartial, promiseDueDate: params.isPartial ? params.expectedDueDate : undefined,
          securityDeposit: params.secDepositNum > 0 ? String(params.secDepositNum) : undefined,
        };
      } catch (err) {
        const status = typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number' ? err.status : undefined;
        const code = typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string' ? err.code : undefined;
        logger.warn('Admission submission rejected', { status, code });
        return null;
      }
    },
    [admitMutation, liveBranchId, liveOptions, tErrors],
  );

  return {
    liveBranchId, liveBranchName, liveOptions, validateCoupon, submitLiveAdmission,
    isOptionsLoading: branchQuery.isPending || optionsQuery.isPending,
    isOptionsError: branchQuery.isError || optionsQuery.isError,
    refetchOptions: () => Promise.all([branchQuery.refetch(), optionsQuery.refetch()]),
    isSubmitting: admitMutation.isPending,
  };
}
