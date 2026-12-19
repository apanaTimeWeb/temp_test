'use client';
// RESPONSIBILITY: TanStack Query v5 read hook for attendance_daily with strict session/tenant scoping.

import { fetchManagerDailyAttendance } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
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
import { getCurrentUser } from '@/lib/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

function mapLiveStudents(data: unknown): Student[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows.map((raw) => {
    const r = raw as Record<string, unknown>;
    const st = String(r.status ?? '').toUpperCase();
    const status: AttStatus =
      st === 'ABSENT' || st === 'ON_LEAVE' || st === 'EXCUSED'
        ? 'absent'
        : st === 'LATE'
          ? 'late'
          : st === 'PRESENT' || st === 'CHECKED_IN' || st === 'CHECKED_OUT' || st === 'OVERSTAY'
            ? 'present'
            : null;
    const name = String(r.studentName ?? r.memberName ?? r.name ?? '').trim();
    const parts = name.split(/\s+/).filter(Boolean);
    const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();
    return {
      id: String(r.memberId ?? r.id ?? ''),
      ...(r.branchId ? { branchId: String(r.branchId) } : {}),
      smartId: String(r.smartId ?? r.memberCode ?? r.memberId ?? ''),
      initials,
      name,
      seat: String(r.seatCode ?? r.seat ?? ''),
      shift: String(r.shiftName ?? r.shift ?? ''),
      shiftEnd: r.shiftEnd ? String(r.shiftEnd) : undefined,
      inTime: String(r.inTime ?? ''),
      outTime: String(r.outTime ?? ''),
      status,
      phone: r.phone ? String(r.phone) : undefined,
      isOverstay: Boolean(r.isOverstay ?? st === 'OVERSTAY'),
      overstayMinutes: typeof r.overstayMinutes === 'number' ? r.overstayMinutes : 0,
      consecutiveAbsent: Number(r.consecutiveAbsentDays ?? r.consecutiveAbsent ?? 0),
    };
  });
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
      branchId: scopeOverride?.branchId ?? sessionUser?.branchId ?? sessionUser?.libraryId ?? null,
      userId: scopeOverride?.userId ?? sessionUser?.id ?? null,
    }),
    [scopeOverride?.tenantId, scopeOverride?.branchId, scopeOverride?.userId, sessionUser?.tenantId, sessionUser?.libraryId, sessionUser?.branchId, sessionUser?.id],
  );

  const rosterKey = MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.byDate(date, scope);

  const rosterQuery = useQuery({
    queryKey: rosterKey,
    staleTime: 20_000,
    queryFn: async (): Promise<Student[]> => {
      const res = await fetchManagerDailyAttendance(
        date,
        scope.branchId ? { branchId: scope.branchId } : undefined,
      );
      if (!res.success) throw res;
      return mapLiveStudents(res.data);
    },
  });

  const students = rosterQuery.data ?? [];

  const setStatus = useCallback(
    (studentId: string, status: AttStatus) => {
      queryClient.setQueryData<Student[]>(rosterKey, (prev = []) =>
        prev.map((s) => (s.id === studentId ? { ...s, status } : s)),
      );
    },
    [queryClient, rosterKey],
  );

  const setField = useCallback(
    (studentId: string, field: ManagerAttendanceDailyTimeField, val: string) => {
      queryClient.setQueryData<Student[]>(rosterKey, (prev = []) =>
        prev.map((s) => (s.id === studentId ? { ...s, [field]: val } : s)),
      );
    },
    [queryClient, rosterKey],
  );

  const mutations = useManagerAttendanceDailyMutations(date, students, scope);

  const safeError = rosterQuery.isError
    ? resolveDailyAttendanceErrorMessage(rosterQuery.error, (k: DailyAttendanceErrorKey) => tErrors(k))
    : null;

  return {
    students,
    setStatus,
    setField,
    refetchRoster: rosterQuery.refetch,
    isLoading: rosterQuery.isPending,
    isFetching: rosterQuery.isFetching,
    isError: rosterQuery.isError,
    error: safeError,
    ...mutations,
  };
}
