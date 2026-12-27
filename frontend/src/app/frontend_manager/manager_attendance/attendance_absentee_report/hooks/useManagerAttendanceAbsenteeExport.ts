'use client';
// RESPONSIBILITY: Server CSV export mutation hook for attendance_absentee_report.

import { exportManagerAbsenteeReportCsv } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import type {
  ManagerAttendanceAbsenteeReportQueryParams,
  ManagerAttendanceAbsenteeReportTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { downloadServerAbsenteeReportCsv } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportCsv';
import {
  resolveAbsenteeErrorMessage,
  type AbsenteeReportErrorKey,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportErrorHelpers';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { toast } from '@/lib/toast';

export function useManagerAttendanceAbsenteeExport(scope: ManagerAttendanceAbsenteeReportTenantScope) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const tErrors = useTranslations('manager.manager_absentee_report.errors');

  const mutation = useMutation({
    mutationFn: async (filters?: ManagerAttendanceAbsenteeReportQueryParams) => {
      const res = await exportManagerAbsenteeReportCsv({
        ...(scope.branchId ? { branchId: scope.branchId } : {}),
        ...(filters ?? {}),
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
    async (filters?: ManagerAttendanceAbsenteeReportQueryParams): Promise<void> => {
      try {
        await mutation.mutateAsync(filters);
      } catch {
        // handled in onError
      }
    },
    [mutation],
  );

  return { exportServerCsv, isExportingCsv: mutation.isPending };
}
