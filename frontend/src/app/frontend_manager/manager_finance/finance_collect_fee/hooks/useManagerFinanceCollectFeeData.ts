'use client';

import {
  lookupManagerCollectFeeStudents,
  submitManagerCollectFee,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/api/manager_finance_collect_fee.api';
import { MANAGER_FINANCE_COLLECT_FEE_STUDENTS } from '@/app/frontend_manager/manager_finance/finance_collect_fee/hooks/ManagerFinanceCollectFeeDemoRepository';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export type CollectFeeStudentRecord = (typeof MANAGER_FINANCE_COLLECT_FEE_STUDENTS)[number];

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
    status: String(row.status ?? 'active').toLowerCase() as 'active',
    dueAmount: Number(row.dueAmountMinor ?? row.dueAmount ?? 0),
    plan: String(row.plan ?? row.planName ?? 'Regular Seat Plan'),
    shift: String(row.shift ?? row.shiftName ?? 'General'),
    seat: String(row.seat ?? row.seatNumber ?? 'N/A'),
    validUpto: String(row.validUpto ?? fallbackDate),
  }));
}

/** Manages student lookup, demo-vs-live data isolation, and idempotent fee collection submissions. */
export function useManagerFinanceCollectFeeData(debouncedSearch: string, todayDateStr: string) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [liveStudents, setLiveStudents] = useState<CollectFeeStudentRecord[]>(() =>
    isDemoMode ? MANAGER_FINANCE_COLLECT_FEE_STUDENTS : [],
  );

  const refreshLookup = useCallback(
    async (query: string, isActive?: () => boolean) => {
      try {
        const res = await lookupManagerCollectFeeStudents(query);
        if (isActive && !isActive()) return;
        if (!res.success) {
          setLiveStudents([]);
          toast.error(res.message || 'Failed to load students', { id: 'collect-fee-lookup-error' });
          return;
        }
        const payload = res.data;
        const raw = Array.isArray(payload)
          ? payload
          : payload && typeof payload === 'object' && Array.isArray(payload.data)
            ? payload.data
            : [];
        setLiveStudents(mapStudentRows(raw, todayDateStr));
      } catch (err) {
        if (isActive && !isActive()) return;
        setLiveStudents([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load students', {
          id: 'collect-fee-lookup-error',
        });
      }
    },
    [todayDateStr],
  );

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void refreshLookup(debouncedSearch, () => active);
    return () => {
      active = false;
    };
  }, [isDemoMode, debouncedSearch, refreshLookup]);

  const submitCollection = useCallback(
    async (payload: CollectFeeSubmitPayload): Promise<boolean> => {
      if (isDemoMode) return true;
      try {
        const res = await submitManagerCollectFee(payload, createIdempotencyKey());
        if (!res.success) {
          toast.error(res.message || 'Failed to collect fee', { id: 'collect-fee-submit-error' });
          return false;
        }
        void refreshLookup(debouncedSearch);
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to collect fee', {
          id: 'collect-fee-submit-error',
        });
        return false;
      }
    },
    [isDemoMode, debouncedSearch, refreshLookup],
  );

  return {
    isDemoMode,
    students: liveStudents,
    submitCollection,
  };
}
