'use client';
// DATA FLOW: debouncedSearch + tenant scope -> TanStack Query v5 lookup & idempotent POST mutation -> collect_fee.api -> backend.

import {
  type CollectFeeCouponValidationPayload, fetchManagerCollectFeePaymentModes, fetchManagerCollectFeeStudentPlan,
  lookupManagerCollectFeeStudents, submitManagerCollectFee, validateManagerCollectFeeCoupon,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/api/manager_finance_collect_fee.api';
import { MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_collect_fee/api/manager_finance_collect_fee.query_keys';
import type { ManagerFinanceCollectFeeStudent, ManagerFinanceCollectFeeTenantScope } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import { CollectFeeRequestError, mapCollectFeeStudentRows, resolveCollectFeeErrorKey } from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeMapper';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

export type CollectFeeStudentRecord = ManagerFinanceCollectFeeStudent;
export type CollectFeeValidatedCoupon = CollectFeeCouponValidationPayload;
export { CollectFeeRequestError };

export interface CollectFeeSubmitPayload {
  memberId: string;
  amountMinor: number;
  lateFeeMinor?: number;
  paymentDate?: string;
  billingMonth?: string;
  monthsToRenew?: number;
  collectionType?: 'monthly' | 'dues' | 'fine' | 'partial' | 'locker';
  periodStart?: string;
  periodEnd?: string;
  targetAmountMinor?: number;
  promisedDate?: string;
  couponId?: string;
  couponCode?: string;
  promiseId?: string;
  mode: string;
  txnId?: string;
  remark?: string;
  compositeItems?: Array<{ id: string; label: string; amountMinor: number }>;
}
export interface CollectFeeSubmitResult {
  paymentId?: string; receiptNumber?: string; remainingDueMinor?: number; feeStatus?: string; paymentDate?: string;
}
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Manages live student lookup and idempotent fee collection submissions via TanStack Query v5. */
export function useManagerFinanceCollectFeeData(
  debouncedSearch: string,
  todayDateStr: string,
  scope: ManagerFinanceCollectFeeTenantScope = {},
  selectedStudentId?: string | number | null,
) {
  const tErrors = useTranslations('manager.manager_collect_fee.errors');
  const queryClient = useQueryClient();
  const submitKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const resolveError = useCallback(
    (err: unknown, fallback: 'LOAD_FAILED' | 'SUBMIT_FAILED'): string => {
      const mapped = tErrors(resolveCollectFeeErrorKey(err, fallback));
      if (
        err instanceof CollectFeeRequestError
        && err.statusCode >= StatusCodes.BAD_REQUEST
        && err.statusCode < StatusCodes.INTERNAL_SERVER_ERROR
        && err.statusCode !== StatusCodes.UNAUTHORIZED
        && err.errorCode !== 'INVALID_RESPONSE_SCHEMA'
      ) {
        return resolveSafeApiErrorMessage(err.serverMessage, err.statusCode, mapped);
      }
      return mapped;
    },
    [tErrors],
  );
  const tenantScope = useMemo(() => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }), [scope.tenantId, scope.branchId, scope.userId]);
  const lookupQuery = useQuery({
    queryKey: MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.lookup(debouncedSearch, tenantScope),
    staleTime: 20_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<CollectFeeStudentRecord[]> => {
      const res = await lookupManagerCollectFeeStudents(debouncedSearch);
      if (!res.success) throw new CollectFeeRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED', res.message);
      const raw = Array.isArray(res.data) ? res.data : res.data && typeof res.data === 'object' && Array.isArray(res.data.data) ? res.data.data : [];
      return mapCollectFeeStudentRows(raw as Array<Record<string, unknown>>, todayDateStr);
    },
  });
  const normalizedStudentId = selectedStudentId ? String(selectedStudentId).trim() : '';
  const studentPlanQuery = useQuery({
    queryKey: [...MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(tenantScope), 'student-plan', normalizedStudentId] as const,
    enabled: UUID_RE.test(normalizedStudentId),
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerCollectFeeStudentPlan(normalizedStudentId);
      if (!res.success) throw new CollectFeeRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED', res.message);
      return res.data;
    },
  });
  const paymentModesQuery = useQuery({
    queryKey: [...MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(tenantScope), 'payment-modes'] as const,
    staleTime: 300_000,
    queryFn: async () => {
      const res = await fetchManagerCollectFeePaymentModes();
      if (!res.success) {
        logger.warn('Failed to fetch collect-fee payment modes', { errorCode: res.errorCode, statusCode: res.statusCode });
        throw new CollectFeeRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED', res.message);
      }
      return res.data;
    },
  });
  const collectMutation = useMutation({
    mutationFn: async (payload: CollectFeeSubmitPayload): Promise<CollectFeeSubmitResult> => {
      const signature = JSON.stringify({
        memberId: payload.memberId, amountMinor: payload.amountMinor, lateFeeMinor: payload.lateFeeMinor ?? 0,
        paymentDate: payload.paymentDate ?? '', billingMonth: payload.billingMonth ?? '', monthsToRenew: payload.monthsToRenew ?? 1,
        collectionType: payload.collectionType ?? '', targetAmountMinor: payload.targetAmountMinor ?? 0, promisedDate: payload.promisedDate ?? '',
        couponId: payload.couponId ?? '', couponCode: payload.couponCode ?? '', promiseId: payload.promiseId ?? '',
        mode: payload.mode, txnId: payload.txnId ?? '', remark: payload.remark ?? '', compositeItems: payload.compositeItems ?? [],
      });
      if (submitKeyRef.current?.signature !== signature) submitKeyRef.current = { signature, key: createIdempotencyKey() };
      const res = await submitManagerCollectFee(payload, submitKeyRef.current.key);
      if (!res.success) throw new CollectFeeRequestError(res.statusCode, res.errorCode || 'SUBMIT_FAILED', res.message);
      return {
        paymentId: res.data.paymentId ?? res.data.id, receiptNumber: res.data.receiptNumber,
        remainingDueMinor: res.data.remainingDueMinor, feeStatus: res.data.feeStatus, paymentDate: res.data.paymentDate,
      };
    },
    onSuccess: async () => {
      submitKeyRef.current = null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(tenantScope) }),
        queryClient.invalidateQueries({ queryKey: ['manager_dashboard_overview'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'subscriptions'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'renewals'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'payment_promises'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'fines_payments'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'finance', 'trust_scores'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'members'] }),
        queryClient.invalidateQueries({ queryKey: ['manager', 'accounting', 'daily_settlement'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'finance'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'accounting'] }),
      ]);
    },
    onError: (err) => toast.error(resolveError(err, 'SUBMIT_FAILED'), { id: 'collect-fee-submit-error' }),
  });
  const submitCollection = useCallback(async (payload: CollectFeeSubmitPayload) => {
    try { return await collectMutation.mutateAsync(payload); } catch { return null; }
  }, [collectMutation]);
  const validateCoupon = useCallback(async (code: string, memberId?: string, amountMinor?: number): Promise<{ ok: true; coupon: CollectFeeValidatedCoupon } | { ok: false; message: string }> => {
    const res = await validateManagerCollectFeeCoupon(code, memberId, amountMinor);
    if (!res.success || !res.data) {
      return { ok: false, message: resolveError(new CollectFeeRequestError(res.success ? StatusCodes.BAD_GATEWAY : res.statusCode, res.success ? 'INVALID_RESPONSE_SCHEMA' : res.errorCode || 'LOAD_FAILED', res.success ? undefined : res.message), 'LOAD_FAILED') };
    }
    return { ok: true, coupon: res.data };
  }, [resolveError]);
  return {
    students: lookupQuery.data ?? [], studentPlan: studentPlanQuery.data ?? null, paymentModes: paymentModesQuery.data ?? [],
    paymentModesError: paymentModesQuery.isError ? resolveError(paymentModesQuery.error, 'LOAD_FAILED') : null,
    validateCoupon, submitCollection, isLoading: lookupQuery.isLoading, isFetching: lookupQuery.isFetching,
    isSubmitting: collectMutation.isPending, error: lookupQuery.isError ? resolveError(lookupQuery.error, 'LOAD_FAILED') : null, refetch: lookupQuery.refetch,
  };
}
