import type { ManagerAttendanceQrScannerTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager QR attendance scanner.
 * Isolates scanner state and recent verification caches per tenant/branch/user.
 */
export const MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS = {
  all: (scope: ManagerAttendanceQrScannerTenantScope = {}) =>
    ['manager', 'attendance', 'qr_scanner', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  recentScans: (scope: ManagerAttendanceQrScannerTenantScope = {}) =>
    [...MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.all(scope), 'recent_scans'] as const,
} as const;
