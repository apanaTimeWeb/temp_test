'use client';
// DATA FLOW: debouncedSearch + tenant scope -> TanStack Query v5 lookup & idempotent POST mutation -> collect_fee.api -> backend.

import {
  lookupManagerCollectFeeStudents,
  submitManagerCollectFee,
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
  mode: string;
  txnId?: string;
  receivedBy?: string;
  remark?: string;
}

function mapStudentRows(raw: Array<Record<string, unknown>>, fallbackDate: string): CollectFeeStudentRecord[] {
  return raw.map((row) => ({
    id: (row.id ?? row.memberId ?? '') as number,
    name: String(row.name ?? row.fullName ?? row.studentName ?? ''),
    smartId: String(row.smartId ?? ''),
    phone: String(row.phone ?? ''),
    status: String(row.status ?? 'active').toLowerCase() as CollectFeeStudentRecord['status'],
    dueAmount: Number(row.dueAmountMinor ?? row.dueAmount ?? 0),
    plan: String(row.plan ?? row.planName ?? 'Regular Seat Plan'),
    shift: String(row.shift ?? row.shiftName ?? 'General'),
    seat: String(row.seat ?? row.seatNumber ?? 'N/A'),
    validUpto: String(row.validUpto ?? fallbackDate),
  }));
}

/** Manages live student lookup and idempotent fee collection submissions via TanStack Query v5. */
export function useManagerFinanceCollectFeeData(
  debouncedSearch: string,
  todayDateStr: string,
  scope: ManagerFinanceCollectFeeTenantScope = {},
) {
  const tErrors = useTranslations('manager.manager_collect_fee.errors');
  const queryClient = useQueryClient();
  const submitKeyRef = useRef<string | null>(null);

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

  const collectMutation = useMutation({
    mutationFn: async (payload: CollectFeeSubmitPayload) => {
      const key = submitKeyRef.current ?? createIdempotencyKey();
      submitKeyRef.current = key;
      const res = await submitManagerCollectFee(payload, key);
      if (!res.success) throw new Error(res.message || tErrors('SUBMIT_FAILED'));
      return res.data;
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
    async (payload: CollectFeeSubmitPayload): Promise<boolean> => {
      submitKeyRef.current = createIdempotencyKey();
      return collectMutation.mutateAsync(payload).then(() => true).catch(() => false);
    },
    [collectMutation],
  );

  return {
    students: lookupQuery.data ?? [],
    submitCollection,
    isLoading: lookupQuery.isPending,
    isSubmitting: collectMutation.isPending,
  };
}
