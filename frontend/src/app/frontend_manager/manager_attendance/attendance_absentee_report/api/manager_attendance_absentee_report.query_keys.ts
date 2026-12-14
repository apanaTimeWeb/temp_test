import type { ManagerAttendanceAbsenteeReportTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager absentee report.
 * Isolates absentee report queries by tenantId, branchId, and userId.
 */
export const MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS = {
  all: (scope: ManagerAttendanceAbsenteeReportTenantScope = {}) =>
    ['manager', 'attendance', 'absentee_report', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  list: (scope: ManagerAttendanceAbsenteeReportTenantScope = {}) =>
    [...MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS.all(scope), 'list'] as const,
} as const;
