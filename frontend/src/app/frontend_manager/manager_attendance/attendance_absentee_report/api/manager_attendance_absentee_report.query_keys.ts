import type {
  ManagerAttendanceAbsenteeReportQueryParams,
  ManagerAttendanceAbsenteeReportTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager absentee report.
 * Isolates absentee report queries by tenantId, branchId, userId, and active filters.
 */
export const MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS = {
  all: (scope: ManagerAttendanceAbsenteeReportTenantScope = {}) =>
    ['manager', 'attendance', 'absentee_report', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  list: (scope: ManagerAttendanceAbsenteeReportTenantScope = {}, filters?: ManagerAttendanceAbsenteeReportQueryParams) =>
    [...MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS.all(scope), 'list', ...(filters ? [filters] : [])] as const,
} as const;
