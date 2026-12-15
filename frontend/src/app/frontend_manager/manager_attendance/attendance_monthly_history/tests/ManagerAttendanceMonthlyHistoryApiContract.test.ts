import { fetchManagerAttendanceMonthlyHistory } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.api';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_SCENARIO_LIST } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/mocks/scenarios/manager_attendance_monthly_history.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerAttendanceMonthlyHistory API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates monthly history payload with Zod and passes month param', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_ATTENDANCE_MONTHLY_HISTORY_SCENARIO_LIST,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await fetchManagerAttendanceMonthlyHistory('2026-04');
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/monthly-history?month=2026-04',
      { method: 'GET' },
    );
  });

  it('rejects malformed monthly history payload at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { unexpected: true },
      message: 'OK',
      requestId: 'req-2',
    });

    const res = await fetchManagerAttendanceMonthlyHistory('2026-04');
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('preserves authoritative backend monthlySummary dailyLogs when returned by server', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: [
        {
          studentId: 'mem-1',
          studentName: 'Meera Nair',
          smartId: 'LIB-102',
          shift: 'Morning',
          seat: 'A-12',
          month: '2026-11',
          monthLabel: 'November 2026',
          totalDays: 30,
          totalWorkingDays: 25,
          presentDays: 22,
          absentDays: 2,
          lateDays: 1,
          holidayDays: 5,
          attendanceRate: 92,
          totalStudyHours: 168.5,
          dailyLogs: [
            {
              dayNumber: 1,
              dateStr: '2026-11-01',
              dayOfWeek: 'Sun',
              isSunday: true,
              status: 'holiday',
              inTime: '-',
              outTime: '-',
              studyHours: 0,
              verificationMethod: '-',
            },
          ],
        },
      ],
      message: 'OK',
      requestId: 'req-3',
    });

    const res = await fetchManagerAttendanceMonthlyHistory('2026-11');
    expect(res.success).toBe(true);
    if (res.success && Array.isArray(res.data)) {
      const first = res.data[0];
      expect(first.name).toBe('Meera Nair');
      expect(first.monthlySummary?.presentDays).toBe(22);
      expect(first.monthlySummary?.attendanceRate).toBe(92);
      expect(first.monthlySummary?.dailyLogs).toHaveLength(1);
    }
  });
});
