import { MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS', () => {
  it('isolates recentScans keys by tenantId, branchId, and userId', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };
    const scopeC = { tenantId: 'lib-1', branchId: 'br-2', userId: 'mgr-1' };
    const scopeD = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-2' };

    expect(MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.recentScans(scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.recentScans(scopeB),
    );
    expect(MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.recentScans(scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.recentScans(scopeC),
    );
    expect(MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.recentScans(scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.recentScans(scopeD),
    );
  });
});
