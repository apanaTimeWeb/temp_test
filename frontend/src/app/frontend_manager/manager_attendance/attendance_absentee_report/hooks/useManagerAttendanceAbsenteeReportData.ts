'use client';
// RESPONSIBILITY: TanStack Query v5 read hook for attendance_absentee_report with strict session/tenant scoping.

import { fetchManagerAbsenteeReport } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.query_keys';
import { useManagerAttendanceAbsenteeMutations } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeMutations';
import type {
  ManagerAttendanceAbsenteeReportSampleAbsentee,
  ManagerAttendanceAbsenteeReportTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import {
  resolveAbsenteeErrorMessage,
  type AbsenteeReportErrorKey,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportErrorHelpers';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

function mapAbsenteeRows(data: unknown): ManagerAttendanceAbsenteeReportSampleAbsentee[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows.map((raw) => {
    const r = raw as Record<string, unknown>;
    const name = String(r.name ?? '').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();
    return {
      id: String(r.memberId ?? r.id ?? ''),
      ...(r.branchId ? { branchId: String(r.branchId) } : {}),
      name,
      initials,
      smartId: String(r.smartId ?? r.memberCode ?? r.memberId ?? ''),
      shift: String(r.shiftName ?? r.shift ?? ''),
      daysAbsent: Number(r.consecutiveAbsentDays ?? r.daysAbsent ?? 0),
      lastSeen: String(r.lastAttendanceDate ?? r.lastSeen ?? '').slice(0, 10),
      parentPhone: String(r.parentPhone ?? r.emergencyContact ?? r.phone ?? ''),
      parentEmail: String(r.parentEmail ?? ''),
      notified: Boolean(r.parentNotified ?? r.alerted ?? r.notified ?? false),
      excused: Boolean(r.excused ?? false),
      leaveReason: r.leaveReason ? String(r.leaveReason) : undefined,
      leaveDuration: r.leaveDuration ? String(r.leaveDuration) : undefined,
    };
  });
}

export function useManagerAttendanceAbsenteeReportData(
  scopeOverride?: ManagerAttendanceAbsenteeReportTenantScope,
) {
  const tErrors = useTranslations('manager.manager_absentee_report.errors');
  const sessionUser = getCurrentUser('manager');

  const scope = useMemo<ManagerAttendanceAbsenteeReportTenantScope>(
    () => ({
      tenantId: scopeOverride?.tenantId ?? sessionUser?.tenantId ?? sessionUser?.libraryId ?? null,
      branchId: scopeOverride?.branchId ?? sessionUser?.branchId ?? sessionUser?.libraryId ?? null,
      userId: scopeOverride?.userId ?? sessionUser?.id ?? null,
    }),
    [
      scopeOverride?.tenantId,
      scopeOverride?.branchId,
      scopeOverride?.userId,
      sessionUser?.tenantId,
      sessionUser?.libraryId,
      sessionUser?.branchId,
      sessionUser?.id,
    ],
  );

  const reportQuery = useQuery({
    queryKey: MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS.list(scope),
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerAbsenteeReport(
        scope.branchId ? { branchId: scope.branchId } : undefined,
      );
      if (!res.success) throw res;
      return mapAbsenteeRows(res.data);
    },
  });

  const rowsList = reportQuery.data ?? [];
  const mutations = useManagerAttendanceAbsenteeMutations(rowsList, scope);

  const safeError = reportQuery.isError
    ? resolveAbsenteeErrorMessage(reportQuery.error, (k: AbsenteeReportErrorKey) => tErrors(k))
    : null;

  return {
    rowsList,
    refetchReport: reportQuery.refetch,
    isLoading: reportQuery.isPending,
    isError: reportQuery.isError,
    error: safeError,
    ...mutations,
  };
}
