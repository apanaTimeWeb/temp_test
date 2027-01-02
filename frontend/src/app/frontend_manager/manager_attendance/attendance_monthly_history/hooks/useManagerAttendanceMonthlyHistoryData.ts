'use client';
// DATA FLOW: attendance_monthly_history page -> TanStack Query v5 -> attendance_monthly_history.api -> backend.
// RESPONSIBILITY: Fetch tenant/branch/user-scoped monthly attendance summaries without placeholderData leakage or queryFn toasts.

import { fetchAllMonthlyHistoryPages } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.api';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.query_keys';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import type {
  ManagerAttendanceMonthlyHistoryErrorKey,
  ManagerAttendanceMonthlyHistoryTenantScope,
  Student,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import {
  MonthlyHistoryRequestError,
  resolveMonthlyHistoryErrorKey,
  resolveMonthlyHistoryErrorMessage,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryErrorHelpers';
import { getCurrentUser } from '@/lib/auth';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export function useManagerAttendanceMonthlyHistoryData(
  resolvedMonth: string | undefined,
  scope: ManagerAttendanceMonthlyHistoryTenantScope = {},
  customRange?: { startDate?: string; endDate?: string },
) {
  const tErrors = useTranslations('manager.manager_attendance_monthly_history.errors');
  const sessionUser = getCurrentUser('manager');
  const startDate = customRange?.startDate?.trim() || undefined;
  const endDate = customRange?.endDate?.trim() || undefined;
  const tenantScope = useMemo<ManagerAttendanceMonthlyHistoryTenantScope>(
    () => ({
      tenantId: scope.tenantId ?? sessionUser?.tenantId ?? sessionUser?.libraryId ?? null,
      branchId: scope.branchId ?? sessionUser?.branchId ?? null,
      userId: scope.userId ?? sessionUser?.id ?? null,
    }),
    [scope.tenantId, scope.branchId, scope.userId, sessionUser?.tenantId, sessionUser?.libraryId, sessionUser?.branchId, sessionUser?.id],
  );

  const query = useQuery({
    queryKey: [...MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth(resolvedMonth, tenantScope), startDate ?? '', endDate ?? ''],
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Student[]> => {
      const res = await fetchAllMonthlyHistoryPages({
        month: resolvedMonth,
        ...(startDate && endDate ? { startDate, endDate } : {}),
        branchId: tenantScope.branchId ?? undefined,
      });
      if (!res.success) {
        throw new MonthlyHistoryRequestError(
          res.statusCode ?? MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR,
          res.errorCode || 'LOAD_FAILED',
          res.message,
        );
      }
      return res.data as Student[];
    },
  });

  const errorKey: ManagerAttendanceMonthlyHistoryErrorKey | null = query.isError
    ? resolveMonthlyHistoryErrorKey(
        query.error instanceof MonthlyHistoryRequestError ? query.error.statusCode : undefined,
        'LOAD_FAILED',
        query.error instanceof MonthlyHistoryRequestError ? query.error.errorCode : undefined,
      )
    : null;

  const errorMessage = query.isError
    ? resolveMonthlyHistoryErrorMessage(query.error, tErrors, 'LOAD_FAILED')
    : null;

  return {
    students: query.data ?? [],
    tenantScope,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    errorKey,
    errorMessage,
    refetch: query.refetch,
  };
}
