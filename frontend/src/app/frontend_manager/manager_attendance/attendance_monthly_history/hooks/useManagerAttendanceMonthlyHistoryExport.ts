'use client';
// RESPONSIBILITY: TanStack Query mutation hook for server-generated monthly attendance CSV export.

import { exportManagerAttendanceMonthlyHistoryCsv } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.api';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants';
import type { ManagerAttendanceMonthlyHistoryTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { downloadServerMonthlyHistoryCsv } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryCsv';
import {
  MonthlyHistoryRequestError,
  resolveMonthlyHistoryErrorMessage,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryErrorHelpers';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

export function useManagerAttendanceMonthlyHistoryExport(
  selectedMonth: string,
  tenantScope: ManagerAttendanceMonthlyHistoryTenantScope,
) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');
  const tErrors = useTranslations('manager.manager_attendance_monthly_history.errors');

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await exportManagerAttendanceMonthlyHistoryCsv({
        month: selectedMonth,
        branchId: tenantScope.branchId ?? undefined,
      });
      if (!res.success) {
        throw new MonthlyHistoryRequestError(
          res.statusCode ?? MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR,
          res.errorCode || 'EXPORT_FAILED',
          res.message,
        );
      }
      return res.data;
    },
    onSuccess: (payload) => {
      downloadServerMonthlyHistoryCsv(payload, selectedMonth);
      if (payload.truncated) {
        toast.warning(
          tUi('toast_server_csv_truncated', { count: payload.count, total: payload.totalMatching ?? payload.count }),
          { id: 'monthly-history-server-csv-success' },
        );
        return;
      }
      toast.success(tUi('server_csv_exported', { count: payload.count }), {
        id: 'monthly-history-server-csv-success',
      });
    },
    onError: (err) => {
      toast.error(resolveMonthlyHistoryErrorMessage(err, tErrors, 'EXPORT_FAILED'), {
        id: 'monthly-history-server-csv-error',
      });
    },
  });

  const authorizeMemberExport = async (memberId: string): Promise<boolean> => {
    const res = await exportManagerAttendanceMonthlyHistoryCsv({
      month: selectedMonth,
      branchId: tenantScope.branchId ?? undefined,
      memberId,
    });
    if (!res.success) {
      const err = new MonthlyHistoryRequestError(
        res.statusCode ?? MANAGER_ATTENDANCE_MONTHLY_HISTORY_HTTP_STATUS.INTERNAL_SERVER_ERROR,
        res.errorCode || 'EXPORT_FAILED',
        res.message,
      );
      toast.error(resolveMonthlyHistoryErrorMessage(err, tErrors, 'EXPORT_FAILED'), {
        id: 'monthly-history-member-csv-error',
      });
      return false;
    }
    return true;
  };

  return {
    exportServerCsv: () => mutation.mutate(),
    authorizeMemberExport,
    isExportingServerCsv: mutation.isPending,
  };
}
