import { MANAGER_ATTENDANCE_DAILY_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.query_keys';
import { describe, expect, it } from 'vitest';

describe('MANAGER_ATTENDANCE_DAILY_QUERY_KEYS', () => {
  it('isolates daily attendance keys by tenantId, branchId, userId, and date', () => {
    const scopeA = { tenantId: 'lib-1', branchId: 'br-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'lib-2', branchId: 'br-1', userId: 'mgr-1' };

    expect(MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.byDate('2026-04-01', scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.byDate('2026-04-01', scopeB),
    );
    expect(MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.byDate('2026-04-01', scopeA)).not.toEqual(
      MANAGER_ATTENDANCE_DAILY_QUERY_KEYS.byDate('2026-04-02', scopeA),
    );
  });
});
