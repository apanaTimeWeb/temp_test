'use client';
// DATA FLOW: attendance_monthly_history page -> TanStack Query v5 -> attendance_monthly_history.api -> backend.

import { fetchManagerAttendanceMonthlyHistory } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.api';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.query_keys';
import type {
  ManagerAttendanceMonthlyHistoryTenantScope,
  Student,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { toast } from 'sonner';

export function useManagerAttendanceMonthlyHistoryData(
  resolvedMonth: string | undefined,
  scope: ManagerAttendanceMonthlyHistoryTenantScope = {},
) {
  const tErrors = useTranslations('manager.manager_attendance_monthly_history.errors');
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const query = useQuery({
    queryKey: MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth(resolvedMonth, tenantScope),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async (): Promise<Student[]> => {
      const res = await fetchManagerAttendanceMonthlyHistory(resolvedMonth);
      if (!res.success) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'attendance-monthly-history-fetch-error' });
        throw new Error(msg);
      }
      const rows = Array.isArray(res.data)
        ? res.data
        : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
          ? (res.data as { items: unknown[] }).items
          : [];
      return rows as Student[];
    },
  });

  return {
    students: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
  };
}
