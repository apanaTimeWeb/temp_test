import type { ManagerAttendanceDailyTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager daily attendance.
 * Isolates daily attendance rosters by tenantId, branchId, userId, and date.
 */
export const MANAGER_ATTENDANCE_DAILY_QUERY_KEYS = {
  all: (scope: ManagerAttendanceDailyTenantScope = {}) =>
    ['manager', 'attendance', 'daily', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  byDate: (date: string, scope: ManagerAttendanceDailyTenantScope = {}) =>
    [...MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.all(scope), date] as const,
} as const;
