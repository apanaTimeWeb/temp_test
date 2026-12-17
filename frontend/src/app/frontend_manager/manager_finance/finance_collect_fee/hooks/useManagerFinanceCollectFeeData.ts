'use client';
// DATA FLOW: debouncedSearch + tenant scope -> TanStack Query v5 lookup & idempotent POST mutation -> collect_fee.api -> backend.

import {
  type CollectFeeCouponValidationPayload,
  fetchManagerCollectFeePaymentModes,
  fetchManagerCollectFeeStudentPlan,
  lookupManagerCollectFeeStudents,
  submitManagerCollectFee,
  validateManagerCollectFeeCoupon,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/api/manager_finance_collect_fee.api';
import { MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_collect_fee/api/manager_finance_collect_fee.query_keys';
import type {
  ManagerFinanceCollectFeeStudent,
  ManagerFinanceCollectFeeTenantScope,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

export type CollectFeeStudentRecord = ManagerFinanceCollectFeeStudent;

export interface CollectFeeSubmitPayload {
  memberId: string;
  amountMinor: number;
  lateFeeMinor?: number;
  couponId?: string;
  couponCode?: string;
  mode: string;
  txnId?: string;
  receivedBy?: string;
  remark?: string;
}

export type CollectFeeValidatedCoupon = CollectFeeCouponValidationPayload;

export interface CollectFeeSubmitResult {
  paymentId?: string;
  receiptNumber?: string;
  remainingDueMinor?: number;
  feeStatus?: string;
  paymentDate?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeMemberStatus(raw: unknown): CollectFeeStudentRecord['status'] {
  const val = String(raw ?? 'active').trim().toLowerCase();
  if (val === 'suspended') return 'suspended';
  if (val === 'expired' || val === 'overdue' || val === 'inactive') return 'expired';
  return 'active';
}

function mapStudentRows(raw: Array<Record<string, unknown>>, fallbackDate: string): CollectFeeStudentRecord[] {
  return raw.map((row) => ({
    id: (row.id ?? row.memberId ?? '') as string | number,
    name: String(row.name ?? row.fullName ?? row.studentName ?? ''),
    smartId: String(row.smartId ?? ''),
    phone: String(row.phone ?? ''),
    status: normalizeMemberStatus(row.status),
    dueAmount: Number(row.dueFeeMinor ?? row.dueAmountMinor ?? row.dueAmount ?? 0),
    plan: String(row.plan ?? row.planName ?? 'Regular Seat Plan'),
    shift: String(row.shift ?? row.shiftName ?? 'General'),
    seat: String(row.seat ?? row.seatNumber ?? 'N/A'),
    validUpto: String(row.validUpto ?? row.expiryDate ?? fallbackDate),
  }));
}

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

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const lookupQuery = useQuery({
    queryKey: MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.lookup(debouncedSearch, tenantScope),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    queryFn: async (): Promise<CollectFeeStudentRecord[]> => {
      const res = await lookupManagerCollectFeeStudents(debouncedSearch);
      if (!res.success) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'collect-fee-lookup-error' });
        throw new Error(msg);
      }
      const payload = res.data;
      const raw = Array.isArray(payload)
        ? payload
        : payload && typeof payload === 'object' && Array.isArray(payload.data)
          ? payload.data
          : [];
      return mapStudentRows(raw as Array<Record<string, unknown>>, todayDateStr);
    },
  });

  const normalizedStudentId = selectedStudentId ? String(selectedStudentId).trim() : '';
  const isUuidStudent = UUID_RE.test(normalizedStudentId);

  const studentPlanQuery = useQuery({
    queryKey: [...MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(tenantScope), 'student-plan', normalizedStudentId] as const,
    enabled: isUuidStudent,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerCollectFeeStudentPlan(normalizedStudentId);
      if (!res.success) throw new Error(res.message || tErrors('LOAD_FAILED'));
      return res.data;
    },
  });

  const paymentModesQuery = useQuery({
    queryKey: [...MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(tenantScope), 'payment-modes'] as const,
    staleTime: 300_000,
    queryFn: async () => {
      const res = await fetchManagerCollectFeePaymentModes();
      if (!res.success) return [];
      return res.data;
    },
  });

  const collectMutation = useMutation({
    mutationFn: async (payload: CollectFeeSubmitPayload): Promise<CollectFeeSubmitResult> => {
      const signature = JSON.stringify({
        memberId: payload.memberId,
        amountMinor: payload.amountMinor,
        lateFeeMinor: payload.lateFeeMinor ?? 0,
        couponId: payload.couponId ?? '',
        couponCode: payload.couponCode ?? '',
        mode: payload.mode,
        txnId: payload.txnId ?? '',
      });
      if (!submitKeyRef.current || submitKeyRef.current.signature !== signature) {
        submitKeyRef.current = { signature, key: createIdempotencyKey() };
      }
      const res = await submitManagerCollectFee(payload, submitKeyRef.current.key);
      if (!res.success) throw new Error(res.message || tErrors('SUBMIT_FAILED'));
      return {
        paymentId: res.data.paymentId ?? res.data.id,
        receiptNumber: res.data.receiptNumber,
        remainingDueMinor: res.data.remainingDueMinor,
        feeStatus: res.data.feeStatus,
        paymentDate: res.data.paymentDate,
      };
    },
    onSuccess: async () => {
      submitKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('SUBMIT_FAILED'), {
        id: 'collect-fee-submit-error',
      });
    },
  });

  const submitCollection = useCallback(
    async (payload: CollectFeeSubmitPayload): Promise<CollectFeeSubmitResult | null> => {
      try {
        return await collectMutation.mutateAsync(payload);
      } catch {
        return null;
      }
    },
    [collectMutation],
  );

  const validateCoupon = useCallback(
    async (
      code: string,
      memberId?: string,
      amountMinor?: number,
    ): Promise<{ ok: true; coupon: CollectFeeValidatedCoupon } | { ok: false; message: string }> => {
      const res = await validateManagerCollectFeeCoupon(code, memberId, amountMinor);
      if (!res.success || !res.data) {
        return { ok: false, message: res.message || tErrors('LOAD_FAILED') };
      }
      return { ok: true, coupon: res.data };
    },
    [tErrors],
  );

  return {
    students: lookupQuery.data ?? [],
    studentPlan: studentPlanQuery.data ?? null,
    paymentModes: paymentModesQuery.data ?? [],
    validateCoupon,
    submitCollection,
    isLoading: lookupQuery.isLoading,
    isFetching: lookupQuery.isFetching,
    isSubmitting: collectMutation.isPending,
    error: lookupQuery.error instanceof Error ? lookupQuery.error.message : null,
    refetch: lookupQuery.refetch,
  };
}
