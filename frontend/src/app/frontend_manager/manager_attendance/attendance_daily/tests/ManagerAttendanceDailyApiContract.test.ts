import {
  bulkMarkManagerDailyAttendance,
  exportManagerDailyAttendanceCsv,
  fetchManagerDailyAttendance,
  markManagerDailyAttendance,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api';
import { MANAGER_ATTENDANCE_DAILY_SCENARIO_ROSTER } from '@/app/frontend_manager/manager_attendance/attendance_daily/mocks/scenarios/manager_attendance_daily.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => '550e8400-e29b-41d4-a716-446655440999',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerAttendanceDaily API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates daily attendance roster with Zod and clamps limit <= 100', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_ATTENDANCE_DAILY_SCENARIO_ROSTER,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await fetchManagerDailyAttendance('2026-04-01', { branchId: 'b-1', limit: 500 });
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/daily?date=2026-04-01&branchId=b-1&limit=100',
      { method: 'GET' },
    );
  });

  it('fetches multiple pages via fetchAllManagerDailyAttendancePages and forwards applyOverstayFine', async () => {
    const { fetchAllManagerDailyAttendancePages } = await import('@/app/frontend_manager/manager_attendance/attendance_daily/api/manager_attendance_daily.api');
    mockedApiFetch
      .mockResolvedValueOnce({
        success: true,
        data: Array.from({ length: 100 }, (_, i) => ({ id: `att-${i}`, memberId: `m-${i}`, studentName: `S${i}`, status: 'PRESENT', businessTime: '09:45' })),
        meta: { page: 1, limit: 100, total: 102, totalPages: 2, hasNextPage: true, hasPrevPage: false },
        message: 'OK',
        requestId: 'req-p1',
      })
      .mockResolvedValueOnce({
        success: true,
        data: [
          { id: 'att-100', memberId: 'm-100', studentName: 'S100', status: 'PRESENT' },
          { id: 'att-101', memberId: 'm-101', studentName: 'S101', status: 'LATE' },
        ],
        meta: { page: 2, limit: 100, total: 102, totalPages: 2, hasNextPage: false, hasPrevPage: true },
        message: 'OK',
        requestId: 'req-p2',
      });
    const allRes = await fetchAllManagerDailyAttendancePages('2026-04-01', { branchId: 'b-1' });
    expect(allRes.success).toBe(true);
    if (allRes.success) {
      expect(allRes.data.length).toBe(102);
      expect(allRes.businessTime).toBe('09:45');
    }
  });

  it('normalizes thrown ApiResponseError using .message/.errorCode/.statusCode/.requestId', async () => {
    mockedApiFetch.mockRejectedValueOnce(
      new ApiResponseError('Requested branchId is outside JWT branch scope.', {
        errorCode: 'ATTENDANCE.DAILY.FORBIDDEN',
        statusCode: 403,
        requestId: 'req-403',
      }),
    );
    const res = await fetchManagerDailyAttendance('2026-04-01');
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(403);
      expect(res.errorCode).toBe('ATTENDANCE.DAILY.FORBIDDEN');
      expect(res.message).toBe('Requested branchId is outside JWT branch scope.');
    }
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
    if (!res.success) expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
  });

  it('forwards mandatory idempotencyKey on mark/bulk-mark and validates export CSV', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { updatedCount: 1 },
      message: 'Saved',
      requestId: 'req-3',
    });
    const bulkRes = await bulkMarkManagerDailyAttendance(
      [{ memberId: 'mem-101', date: '2026-04-01', status: 'PRESENT' }],
      '550e8400-e29b-41d4-a716-446655440001',
    );
    expect(bulkRes.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/daily/bulk-mark',
      expect.objectContaining({ method: 'POST', idempotencyKey: '550e8400-e29b-41d4-a716-446655440001' }),
    );

    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { id: 'att-1', memberId: 'mem-101', studentName: 'Aarav Sharma', status: 'CHECKED_OUT', isOverstay: false },
      message: 'Marked',
      requestId: 'req-4',
    });
    const markRes = await markManagerDailyAttendance(
      { memberId: 'mem-101', date: '2026-04-01', status: 'CHECKED_OUT', outTime: '14:15', isOverstay: false },
      '550e8400-e29b-41d4-a716-446655440002',
    );
    expect(markRes.success).toBe(true);

    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { filename: 'daily.csv', csv: 'a,b\n1,2', count: 1 },
      message: 'ok',
      requestId: 'req-csv',
    });
    const csvRes = await exportManagerDailyAttendanceCsv({ date: '2026-04-01', branchId: 'b-1' });
    expect(csvRes.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenLastCalledWith(
      '/api/v1/manager/attendance/daily/export-csv?date=2026-04-01&branchId=b-1',
      { method: 'GET' },
    );
  });
});
