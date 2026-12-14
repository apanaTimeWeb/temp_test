import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS', () => {
  it('isolates absentee report keys by tenantId, branchId, and userId', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS.list(scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS.list(scopeB),
    );
  });
});
