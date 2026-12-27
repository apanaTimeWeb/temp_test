// RESPONSIBILITY: Tenant-, branch-, and user-scoped TanStack Query keys for manager attendance_staff (U29-B03).

import type { ManagerStaffTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_staff/constants/ManagerAttendanceStaffConstants';

export const MANAGER_ATTENDANCE_STAFF_QUERY_KEYS = {
  all: (scope: ManagerStaffTenantScope = {}) =>
    [
      'manager',
      'attendance',
      'staff',
      scope.tenantId ?? 'default',
      scope.branchId ?? 'default',
      scope.userId ?? 'default',
    ] as const,
  roster: (scope: ManagerStaffTenantScope = {}) =>
    [...MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.all(scope), 'roster'] as const,
  attendanceByDate: (date: string, scope: ManagerStaffTenantScope = {}) =>
    [...MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.all(scope), 'list', date] as const,
  leaves: (scope: ManagerStaffTenantScope = {}) =>
    [...MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.all(scope), 'leaves'] as const,
} as const;
