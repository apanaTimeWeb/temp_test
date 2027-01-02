'use client';
// DATA FLOW: Verified session scope -> TanStack Query v5 seat gap report & enquiries -> backend.
import { MANAGER_SEAT_GAP_HTTP_STATUS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import {
  exportManagerSeatGapReport,
  fetchManagerSeatGapEnquiries,
  fetchManagerSeatGapReport,
  updateManagerSeatGapStatus,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.api';
import {
  MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS,
  type ManagerAccountsSeatGapQueryTenantScope,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/api/manager_accounts_seat_gap_report.query_keys';
import type {
  GapRow,
  ManagerSeatGapStatus,
  MatchingLead,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { downloadServerSeatGapCsv } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportCsv';
import {
  SeatGapDomainError,
  resolveSeatGapErrorMessage,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportErrorHelpers';
import { StatusCodes } from 'http-status-codes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

function useSeatGapSessionScope(libraryId?: string): ManagerAccountsSeatGapQueryTenantScope {
  return useMemo(() => {
    const user = getCurrentUser('manager');
    return {
      tenantId: user?.tenantId ?? user?.libraryId ?? libraryId,
      branchId: user?.branchId ?? undefined,
      userId: user?.id ?? user?.userId,
    };
  }, [libraryId]);
}

const extractSafeSeatGapDetail = (res: { statusCode?: number; message?: unknown }): string | undefined => {
  const status = res.statusCode ?? 0;
  if (
    status !== MANAGER_SEAT_GAP_HTTP_STATUS.BAD_REQUEST &&
    status !== MANAGER_SEAT_GAP_HTTP_STATUS.FORBIDDEN &&
    status !== MANAGER_SEAT_GAP_HTTP_STATUS.NOT_FOUND &&
    status !== MANAGER_SEAT_GAP_HTTP_STATUS.CONFLICT &&
    status !== StatusCodes.UNPROCESSABLE_ENTITY
  ) {
    return undefined;
  }
  const resolved = resolveSafeApiErrorMessage(typeof res.message === 'string' ? res.message : undefined, status, '');
  return resolved || undefined;
};

export function useManagerSeatGapReportData(libraryId?: string) {
  const queryClient = useQueryClient();
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');
  const tErrors = useTranslations('manager.manager_seat_gap_report.errors');
  const sessionScope = useSeatGapSessionScope(libraryId);
  const statusKeyRef = useRef<{ targetId: string; status: ManagerSeatGapStatus; key: string } | null>(null);

  const query = useQuery({
    queryKey: MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.scopedList(sessionScope),
    staleTime: 30_000,
    queryFn: async (): Promise<GapRow[]> => {
      const res = await fetchManagerSeatGapReport(sessionScope.branchId ? { branchId: sessionScope.branchId } : undefined);
      if (!res.success) throw new SeatGapDomainError(res.errorCode, res.statusCode, extractSafeSeatGapDetail(res));
      return res.data;
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (vars: { targetId: string; seatNo: string; nextStatus: ManagerSeatGapStatus }) => {
      if (!statusKeyRef.current || statusKeyRef.current.targetId !== vars.targetId || statusKeyRef.current.status !== vars.nextStatus) {
        statusKeyRef.current = { targetId: vars.targetId, status: vars.nextStatus, key: createIdempotencyKey() };
      }
      const res = await updateManagerSeatGapStatus(vars.targetId, vars.nextStatus, statusKeyRef.current.key);
      if (!res.success) throw new SeatGapDomainError(res.errorCode, res.statusCode, extractSafeSeatGapDetail(res));
      return vars;
    },
    onSuccess: async ({ seatNo, nextStatus }) => {
      statusKeyRef.current = null;
      const statusLabel = nextStatus === 'maintenance' ? tUi('status_under_maintenance_label') : tUi('status_vacant_ready_label');
      toast.success(tUi('toast_status_updated', { seatNo, status: statusLabel }), { id: `manager-seat-gap-toggle-${seatNo}` });
      await queryClient.invalidateQueries({ queryKey: MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.scopedAll(sessionScope) });
    },
  });

  const exportCsvMutation = useMutation({
    mutationFn: async () => {
      const res = await exportManagerSeatGapReport(sessionScope.branchId ? { branchId: sessionScope.branchId } : undefined);
      if (!res.success) throw new SeatGapDomainError(res.errorCode, res.statusCode, extractSafeSeatGapDetail(res));
      downloadServerSeatGapCsv(res.data.filename, res.data.csv);
      return res.data;
    },
    onSuccess: (exported) => {
      toast.success(tUi('toast_server_csv_exported', { count: exported.count }), { id: 'manager-seat-gap-export-server-csv' });
    },
    onError: (err) => {
      toast.error(resolveSeatGapErrorMessage(err, tErrors), { id: 'manager-seat-gap-export-server-csv-error' });
    },
  });

  const updateSeatStatus = useCallback(
    async (seat: GapRow, nextStatus: ManagerSeatGapStatus): Promise<boolean> => {
      if (!seat.id) {
        toast.error(tUi('toast_missing_record_id'), { id: 'manager-seat-gap-status-missing-id' });
        return false;
      }
      try {
        await statusMutation.mutateAsync({ targetId: seat.id, seatNo: seat.seatNo, nextStatus });
        return true;
      } catch (err) {
        toast.error(resolveSeatGapErrorMessage(err, tErrors), { id: 'manager-seat-gap-status-error' });
        return false;
      }
    },
    [statusMutation, tUi, tErrors],
  );

  const exportServerCsv = useCallback(async (): Promise<boolean> => {
    try { await exportCsvMutation.mutateAsync(); return true; } catch { return false; }
  }, [exportCsvMutation]);

  return {
    gapList: query.data ?? [],
    updateSeatStatus,
    exportServerCsv,
    refetchReport: query.refetch,
    isPending: query.isPending,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isUpdatingStatus: statusMutation.isPending,
    isExportingCsv: exportCsvMutation.isPending,
    error: query.isError ? resolveSeatGapErrorMessage(query.error, tErrors) : null,
  };
}

export function useManagerSeatGapRetargetLeads(isOpen: boolean, libraryId?: string) {
  const tErrors = useTranslations('manager.manager_seat_gap_report.errors');
  const sessionScope = useSeatGapSessionScope(libraryId);
  const query = useQuery({
    queryKey: MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.scopedEnquiries(sessionScope),
    enabled: isOpen,
    staleTime: 60_000,
    queryFn: async (): Promise<MatchingLead[]> => {
      const res = await fetchManagerSeatGapEnquiries(sessionScope.branchId ? { branchId: sessionScope.branchId } : undefined);
      if (!res.success) throw new SeatGapDomainError(res.errorCode, res.statusCode, extractSafeSeatGapDetail(res));
      return res.data;
    },
  });
  return {
    leads: query.data ?? [],
    isPending: query.isPending,
    isError: query.isError,
    error: query.isError ? resolveSeatGapErrorMessage(query.error, tErrors) : null,
    refetch: query.refetch,
  };
}
