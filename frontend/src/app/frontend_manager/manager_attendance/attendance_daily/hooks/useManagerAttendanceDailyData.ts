'use client';
// RESPONSIBILITY: TanStack Query v5 read hook for attendance_daily with multi-page fetch, rollback, and tenant TZ clock.

import { fetchAllManagerDailyAttendancePages } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
import { MANAGER_ATTENDANCE_DAILY_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.query_keys';
import { useManagerAttendanceDailyMutations } from '@/app/frontend_manager/manager_attendance/attendance_daily/hooks/useManagerAttendanceDailyMutations';
import type {
  AttStatus,
  ManagerAttendanceDailyTenantScope,
  ManagerAttendanceDailyTimeField,
  Student,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import {
  resolveDailyAttendanceErrorMessage,
  type DailyAttendanceErrorKey,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyErrorHelpers';
import {
  formatTenantBusinessTime,
  mapLiveStudents,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyMapping';
import { getCurrentUser } from '@/lib/auth';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

interface DailyRosterResult {
  students: Student[];
  businessTime?: string;
  businessDate?: string;
}

export function useManagerAttendanceDailyData(
  date: string,
  scopeOverride?: ManagerAttendanceDailyTenantScope,
) {
  const tErrors = useTranslations('manager.manager_attendance.errors');
  const queryClient = useQueryClient();
  const sessionUser = getCurrentUser('manager');

  const scope = useMemo<ManagerAttendanceDailyTenantScope>(
    () => ({
      tenantId: scopeOverride?.tenantId ?? sessionUser?.tenantId ?? sessionUser?.libraryId ?? null,
      branchId: scopeOverride?.branchId ?? sessionUser?.branchId ?? null,
      userId: scopeOverride?.userId ?? sessionUser?.id ?? null,
    }),
    [scopeOverride?.tenantId, scopeOverride?.branchId, scopeOverride?.userId, sessionUser?.tenantId, sessionUser?.libraryId, sessionUser?.branchId, sessionUser?.id],
  );

  const rosterKey = MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.byDate(date, scope);

  const rosterQuery = useQuery({
    queryKey: rosterKey,
    staleTime: 20_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<DailyRosterResult> => {
      const res = await fetchAllManagerDailyAttendancePages(
        date,
        scope.branchId ? { branchId: scope.branchId } : undefined,
      );
      if (!res.success) throw res;
      return {
        students: mapLiveStudents(res.data),
        businessTime: res.businessTime,
        businessDate: res.businessDate,
      };
    },
  });

  const students = useMemo(() => rosterQuery.data?.students ?? [], [rosterQuery.data?.students]);
  const businessTime = rosterQuery.data?.businessTime;
  const mutations = useManagerAttendanceDailyMutations(date, students, scope, businessTime);
  const { markStudentSingle } = mutations;

  const updateRosterCache = useCallback(
    (updater: (prev: Student[]) => Student[]) => {
      const previous = queryClient.getQueryData<DailyRosterResult>(rosterKey);
      queryClient.setQueryData<DailyRosterResult>(rosterKey, (prev) => ({
        businessTime: prev?.businessTime,
        businessDate: prev?.businessDate,
        students: updater(prev?.students ?? []),
      }));
      return previous;
    },
    [queryClient, rosterKey],
  );

  const setStatus = useCallback(
    (studentId: string, status: AttStatus) => {
      const nowTime = businessTime || formatTenantBusinessTime();
      const current = students.find((s) => s.id === studentId);
      const nextInTime = status === 'present' || status === 'late' ? (current?.inTime && current.inTime !== '—' ? current.inTime : nowTime) : '';
      const nextOutTime = status === 'absent' ? '' : (current?.outTime && current.outTime !== '—' ? current.outTime : '');
      const previous = updateRosterCache((prev) => prev.map((s) => (s.id === studentId ? { ...s, status, inTime: nextInTime, outTime: nextOutTime } : s)));
      if (!status) return;
      void markStudentSingle({
        memberId: studentId,
        status: status.toUpperCase(),
        ...(nextInTime ? { inTime: nextInTime } : {}),
        ...(nextOutTime ? { outTime: nextOutTime } : {}),
      }).then((ok) => { if (!ok && previous) queryClient.setQueryData(rosterKey, previous); });
    },
    [businessTime, markStudentSingle, queryClient, rosterKey, students, updateRosterCache],
  );

  const setField = useCallback(
    (studentId: string, field: ManagerAttendanceDailyTimeField, val: string) => {
      const current = students.find((s) => s.id === studentId);
      const previous = updateRosterCache((prev) => prev.map((s) => (s.id === studentId ? { ...s, [field]: val } : s)));
      if (current?.status !== 'present' && current?.status !== 'late') return;
      const nextIn = field === 'inTime' ? val : (current.inTime && current.inTime !== '—' ? current.inTime : '');
      const nextOut = field === 'outTime' ? val : (current.outTime && current.outTime !== '—' ? current.outTime : '');
      void markStudentSingle({
        memberId: studentId,
        status: current.status.toUpperCase(),
        ...(nextIn ? { inTime: nextIn } : {}),
        ...(nextOut ? { outTime: nextOut } : {}),
      }).then((ok) => { if (!ok && previous) queryClient.setQueryData(rosterKey, previous); });
    },
    [markStudentSingle, queryClient, rosterKey, students, updateRosterCache],
  );

  const markOut = useCallback(
    (student: Student) => {
      const nowTime = businessTime || formatTenantBusinessTime();
      const outTime = student.outTime && student.outTime !== '—' ? student.outTime : nowTime;
      const inTime = student.inTime && student.inTime !== '—' ? student.inTime : nowTime;
      const previous = updateRosterCache((prev) => prev.map((s) => (s.id === student.id ? { ...s, status: 'present', inTime, outTime, isOverstay: false, isTurnoverVerified: true } : s)));
      void markStudentSingle({ memberId: student.id, status: 'CHECKED_OUT', inTime, outTime, isOverstay: false }).then((ok) => {
        if (!ok && previous) queryClient.setQueryData(rosterKey, previous);
      });
    },
    [businessTime, markStudentSingle, queryClient, rosterKey, updateRosterCache],
  );

  const safeError = rosterQuery.isError
    ? resolveDailyAttendanceErrorMessage(rosterQuery.error, (k: DailyAttendanceErrorKey) => tErrors(k))
    : null;

  return {
    students, businessTime, setStatus, setField, markOut,
    refetchRoster: rosterQuery.refetch,
    isLoading: rosterQuery.isPending,
    isFetching: rosterQuery.isFetching,
    isError: rosterQuery.isError,
    error: safeError,
    ...mutations,
  };
}
