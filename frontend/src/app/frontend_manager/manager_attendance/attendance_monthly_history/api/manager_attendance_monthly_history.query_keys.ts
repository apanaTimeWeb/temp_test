import type { ManagerAttendanceMonthlyHistoryTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager monthly attendance history.
 * Isolates monthly attendance registers by tenantId, branchId, userId, and month.
 */
export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS = {
  all: (scope: ManagerAttendanceMonthlyHistoryTenantScope = {}) =>
    ['manager', 'attendance', 'monthly_history', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  byMonth: (month: string | undefined, scope: ManagerAttendanceMonthlyHistoryTenantScope = {}) =>
    [...MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.all(scope), month ?? 'current'] as const,
} as const;
