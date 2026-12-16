import {
  bulkMarkManagerDailyAttendance,
  fetchManagerDailyAttendance,
  markManagerDailyAttendance,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
import { MANAGER_ATTENDANCE_DAILY_SCENARIO_ROSTER } from '@/app/frontend_manager/manager_attendance/attendance_daily/mocks/scenarios/manager_attendance_daily.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerAttendanceDaily API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates daily attendance roster with Zod and passes date query param', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_ATTENDANCE_DAILY_SCENARIO_ROSTER,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await fetchManagerDailyAttendance('2026-04-01');
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/daily?date=2026-04-01',
      { method: 'GET' },
    );
  });

  it('rejects malformed daily roster payload at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { unexpected: true },
      message: 'OK',
      requestId: 'req-2',
    });

    const res = await fetchManagerDailyAttendance('2026-04-01');
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on bulk-mark POST', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { updatedCount: 1 },
      message: 'Saved',
      requestId: 'req-3',
    });

    const res = await bulkMarkManagerDailyAttendance(
      [{ memberId: 'mem-101', date: '2026-04-01', status: 'PRESENT' }],
      'idem-att-1',
    );
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/daily/bulk-mark',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-att-1' }),
    );
  });

  it('forwards mandatory idempotencyKey on single mark POST and handles checkout overstay clear', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: {
        id: 'att-1',
        memberId: 'mem-101',
        studentName: 'Aarav Sharma',
        status: 'CHECKED_OUT',
        isOverstay: false,
      },
      message: 'Marked',
      requestId: 'req-4',
    });

    const res = await markManagerDailyAttendance(
      { memberId: 'mem-101', date: '2026-04-01', status: 'CHECKED_OUT', outTime: '14:15', isOverstay: false },
      'idem-att-mark-1',
    );
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/daily/mark',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-att-mark-1' }),
    );
  });
});
