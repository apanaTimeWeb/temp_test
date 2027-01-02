'use client';
// RESPONSIBILITY: Tenant-scoped TanStack Query v5 read hook for attendance_staff roster, daily records, and leaves (U29-B03).

import {
  fetchManagerStaffAttendance,
  fetchManagerStaffLeaves,
  fetchManagerStaffRoster,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/api/manager_attendance_staff.api';
import { MANAGER_ATTENDANCE_STAFF_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_staff/api/manager_attendance_staff.query_keys';
import type {
  ManagerStaffAttendanceRecord,
  ManagerStaffTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/constants/ManagerAttendanceStaffConstants';
import { getCurrentUser } from '@/lib/auth';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export function useManagerAttendanceStaffData(date: string, scopeOverride?: ManagerStaffTenantScope) {
  const sessionUser = getCurrentUser('manager');

  const scope = useMemo<ManagerStaffTenantScope>(
    () => ({
      tenantId: scopeOverride?.tenantId ?? sessionUser?.tenantId ?? sessionUser?.libraryId ?? null,
      branchId: scopeOverride?.branchId ?? sessionUser?.branchId ?? null,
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

  const rosterQuery = useQuery({
    queryKey: MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.roster(scope),
    staleTime: 30_000,
    queryFn: () => fetchManagerStaffRoster(scope.branchId),
  });

  const attendanceQuery = useQuery({
    queryKey: MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.attendanceByDate(date, scope),
    staleTime: 15_000,
    placeholderData: keepPreviousData,
    queryFn: () => fetchManagerStaffAttendance(date, scope.branchId),
  });

  const leavesQuery = useQuery({
    queryKey: MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.leaves(scope),
    staleTime: 20_000,
    queryFn: () => fetchManagerStaffLeaves(scope.branchId),
  });

  const byStaffId = useMemo(() => {
    const map = new Map<string, ManagerStaffAttendanceRecord>();
    for (const row of attendanceQuery.data ?? []) map.set(row.staffId, row);
    return map;
  }, [attendanceQuery.data]);

  const roster = rosterQuery.data ?? [];
  const attendance = attendanceQuery.data ?? [];
  const leaves = leavesQuery.data ?? [];
  const presentCount = attendance.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  const absentCount = attendance.filter((r) => r.status === 'ABSENT').length;
  const pendingLeavesCount = leaves.filter((l) => String(l.status).toUpperCase() === 'PENDING').length;

  return {
    scope,
    roster,
    attendance,
    leaves,
    byStaffId,
    presentCount,
    absentCount,
    pendingLeavesCount,
    rosterQuery,
    attendanceQuery,
    leavesQuery,
  };
}
