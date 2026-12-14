'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 seat gap report & enquiries -> accounts_seat_gap_report.api -> backend.

import {
  fetchManagerSeatGapEnquiries,
  fetchManagerSeatGapReport,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.api';
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.query_keys';
import type {
  GapRow,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { toast } from 'sonner';

export function useManagerSeatGapReportData(libraryId?: string) {
  const queryClient = useQueryClient();
  const listKey = MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.list(libraryId);

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<GapRow[]> => {
      const res = await fetchManagerSeatGapReport();
      if (!res.success) {
        const msg = res.message || 'Failed to load seat gap report.';
        toast.error(msg, { id: 'manager-seat-gap-fetch-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const updateSeatStatus = useCallback(
    (seatNo: string, nextStatus: 'vacant' | 'maintenance') => {
      queryClient.setQueryData<GapRow[]>(listKey, (prev = []) =>
        prev.map((r) => (r.seatNo === seatNo ? { ...r, status: nextStatus } : r)),
      );
    },
    [listKey, queryClient],
  );

  return {
    gapList: query.data ?? [],
    updateSeatStatus,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error.message : null,
  };
}

export function useManagerSeatGapRetargetLeads(isOpen: boolean, libraryId?: string) {
  const query = useQuery({
    queryKey: MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.enquiries(libraryId),
    enabled: isOpen,
    staleTime: 60_000,
    queryFn: async (): Promise<MatchingLead[]> => {
      const res = await fetchManagerSeatGapEnquiries();
      if (!res.success) {
        const msg = res.message || 'Failed to load matching enquiries.';
        toast.error(msg, { id: 'manager-seat-gap-leads-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  return query.data ?? [];
}
