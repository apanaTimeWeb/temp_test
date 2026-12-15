'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 seat gap report & enquiries -> accounts_seat_gap_report.api -> backend.

import {
  fetchManagerSeatGapEnquiries,
  fetchManagerSeatGapReport,
  updateManagerSeatGapStatus,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.api';
import { MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.query_keys';
import type {
  GapRow,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

export function useManagerSeatGapReportData(libraryId?: string) {
  const queryClient = useQueryClient();
  const listKey = MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.list(libraryId);
  const statusKeyRef = useRef<{ targetId: string; status: 'vacant' | 'maintenance'; key: string } | null>(null);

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

  const statusMutation = useMutation({
    mutationFn: async (vars: { targetId: string; seatNo: string; nextStatus: 'vacant' | 'maintenance' }) => {
      if (
        !statusKeyRef.current ||
        statusKeyRef.current.targetId !== vars.targetId ||
        statusKeyRef.current.status !== vars.nextStatus
      ) {
        statusKeyRef.current = {
          targetId: vars.targetId,
          status: vars.nextStatus,
          key: createIdempotencyKey(),
        };
      }
      const res = await updateManagerSeatGapStatus(vars.targetId, vars.nextStatus, statusKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to update seat gap status');
      return vars;
    },
    onSuccess: async ({ seatNo, nextStatus }) => {
      statusKeyRef.current = null;
      toast.success(
        `Seat ${seatNo} status updated to ${nextStatus === 'maintenance' ? 'UNDER MAINTENANCE' : 'VACANT & READY'}.`,
        { id: `manager-seat-gap-toggle-${seatNo}` },
      );
      await queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.all });
    },
  });

  const updateSeatStatus = useCallback(
    async (seat: GapRow, nextStatus: 'vacant' | 'maintenance'): Promise<boolean> => {
      const targetId = seat.id;
      if (!targetId) {
        toast.error('Cannot persist status update: missing record identifier.', {
          id: 'manager-seat-gap-status-missing-id',
        });
        return false;
      }
      try {
        await statusMutation.mutateAsync({ targetId, seatNo: seat.seatNo, nextStatus });
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update seat gap status', {
          id: 'manager-seat-gap-status-error',
        });
        return false;
      }
    },
    [statusMutation],
  );

  return {
    gapList: query.data ?? [],
    updateSeatStatus,
    refetchReport: query.refetch,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isUpdatingStatus: statusMutation.isPending,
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
