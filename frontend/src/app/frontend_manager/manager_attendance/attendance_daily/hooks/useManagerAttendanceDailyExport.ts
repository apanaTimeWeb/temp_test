'use client';
// RESPONSIBILITY: Server CSV export mutation hook for attendance_daily.

import { exportManagerDailyAttendanceCsv } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
import type { ManagerAttendanceDailyTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { downloadServerDailyAttendanceCsv } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyCsv';
import {
  resolveDailyAttendanceErrorMessage,
  type DailyAttendanceErrorKey,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyErrorHelpers';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { toast } from '@/lib/toast';

export function useManagerAttendanceDailyExport(
  date: string,
  scope: ManagerAttendanceDailyTenantScope,
) {
  const tUi = useTranslations('manager.manager_attendance.ui');
  const tErrors = useTranslations('manager.manager_attendance.errors');

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await exportManagerDailyAttendanceCsv({
        date,
        ...(scope.branchId ? { branchId: scope.branchId } : {}),
      });
      if (!res.success) throw res;
      return res.data;
    },
    onSuccess: (payload) => {
      downloadServerDailyAttendanceCsv(payload.csv, payload.filename);
      if (payload.truncated) {
        toast.warning(
          tUi('toast_server_csv_truncated', { count: payload.count, total: payload.totalMatching ?? payload.count }),
          { id: 'attendance-daily-server-csv' },
        );
        return;
      }
      toast.success(tUi('toast_server_csv_success'), { id: 'attendance-daily-server-csv' });
    },
    onError: (err) => {
      toast.error(
        resolveDailyAttendanceErrorMessage(err, (k: DailyAttendanceErrorKey) => tErrors(k)),
        { id: 'attendance-daily-server-csv-error' },
      );
    },
  });

  const exportServerCsv = useCallback(async (): Promise<void> => {
    try {
      await mutation.mutateAsync();
    } catch {
      // handled in onError
    }
  }, [mutation]);

  return { exportServerCsv, isExportingCsv: mutation.isPending };
}
