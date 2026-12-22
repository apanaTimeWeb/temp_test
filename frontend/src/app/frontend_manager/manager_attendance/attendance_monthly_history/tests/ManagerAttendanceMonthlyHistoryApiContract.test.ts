import {
  buildMonthlyHistoryQueryString,
  exportManagerAttendanceMonthlyHistoryCsv,
  fetchManagerAttendanceMonthlyHistory,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/api/manager_attendance_monthly_history.api';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_SCENARIO_LIST } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/mocks/scenarios/manager_attendance_monthly_history.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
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

  it('builds clamped query string matching backend DTO limits', () => {
    const qs = buildMonthlyHistoryQueryString({
      month: '2026-11',
      branchId: 'br-1',
      memberId: 'mem-1',
      smartId: 'SL-'.repeat(40),
      page: 2,
      limit: 500,
    });
    const parsed = new URLSearchParams(qs);
    expect(parsed.get('month')).toBe('2026-11');
    expect(parsed.get('branchId')).toBe('br-1');
    expect(parsed.get('memberId')).toBe('mem-1');
    expect(parsed.get('smartId')?.length).toBe(64);
    expect(parsed.get('page')).toBe('2');
    expect(parsed.get('limit')).toBe('100');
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
      expect(res.statusCode).toBe(502);
    }
  });

  it('normalizes thrown ApiResponseError without crashing caller', async () => {
    mockedApiFetch.mockRejectedValueOnce(
      new ApiResponseError('Forbidden', { statusCode: 403, errorCode: 'FORBIDDEN', requestId: 'req-403' }),
    );

    const res = await fetchManagerAttendanceMonthlyHistory('2026-11');
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(403);
      expect(res.errorCode).toBe('FORBIDDEN');
      expect(res.requestId).toBe('req-403');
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

  it('validates export-csv payload and rejects malformed response', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { filename: 'monthly_2026-11.csv', csv: 'id,name\n1,A', count: 1 },
      message: 'OK',
      requestId: 'req-csv-1',
    });

    const ok = await exportManagerAttendanceMonthlyHistoryCsv({ month: '2026-11', branchId: 'br-1' });
    expect(ok.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/monthly-history/export-csv?month=2026-11&branchId=br-1',
      { method: 'GET' },
    );

    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { wrong: true },
      message: 'OK',
      requestId: 'req-csv-2',
    });

    const bad = await exportManagerAttendanceMonthlyHistoryCsv('2026-11');
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });
});
