import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS', () => {
  it('isolates monthly history keys by tenantId, branchId, userId, and month', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };
    const scopeC = { tenantId: 'lib-1', branchId: 'br-2', userId: 'mgr-1' };
    const scopeD = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-2' };

    expect(MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth('2026-04', scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth('2026-04', scopeB),
    );
    expect(MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth('2026-04', scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth('2026-04', scopeC),
    );
    expect(MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth('2026-04', scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth('2026-04', scopeD),
    );
    expect(MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth('2026-04', scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_MONTHLY_HISTORY_QUERY_KEYS.byMonth('2026-05', scopeA),
    );
  });
});
