'use client';
// RESPONSIBILITY: Server CSV export mutation hook for attendance_absentee_report.

import { exportManagerAbsenteeReportCsv } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import type { ManagerAttendanceAbsenteeReportTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { downloadServerAbsenteeReportCsv } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportCsv';
import {
  resolveAbsenteeErrorMessage,
  type AbsenteeReportErrorKey,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportErrorHelpers';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { toast } from 'sonner';

export function useManagerAttendanceAbsenteeExport(scope: ManagerAttendanceAbsenteeReportTenantScope) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const tErrors = useTranslations('manager.manager_absentee_report.errors');

  const mutation = useMutation({
    mutationFn: async (minDays?: number) => {
      const res = await exportManagerAbsenteeReportCsv({
        ...(scope.branchId ? { branchId: scope.branchId } : {}),
        ...(typeof minDays === 'number' ? { minDays } : {}),
      });
      if (!res.success) throw res;
      return res.data;
    },
    onSuccess: (payload) => {
      downloadServerAbsenteeReportCsv(payload.csv, payload.filename);
      toast.success(tUi('toast_server_csv_success'), { id: 'absentee-server-csv-success' });
    },
    onError: (err) => {
      toast.error(
        resolveAbsenteeErrorMessage(err, (k: AbsenteeReportErrorKey) => tErrors(k)),
        { id: 'absentee-server-csv-error' },
      );
    },
  });

  const exportServerCsv = useCallback(
    async (minDays?: number): Promise<void> => {
      try {
        await mutation.mutateAsync(minDays);
      } catch {
        // handled in onError
      }
    },
    [mutation],
  );

  return { exportServerCsv, isExportingCsv: mutation.isPending };
}
