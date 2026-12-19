import {
  exportManagerAbsenteeReportCsv,
  fetchManagerAbsenteeReport,
  notifyManagerAbsenteeParent,
  sendManagerAbsenteeAlerts,
  setManagerAbsenteeExcusedLeave,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIO_LIST } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/mocks/scenarios/manager_attendance_absentee_report.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => '550e8400-e29b-41d4-a716-446655440999',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerAttendanceAbsenteeReport API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates absentee report list with Zod and forwards clamped query params', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIO_LIST,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await fetchManagerAbsenteeReport({ branchId: 'b-1', minDays: 999, limit: 500 });
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/absentee-report?branchId=b-1&minDays=365&limit=100',
      { method: 'GET' },
    );
    expect(res.success).toBe(true);
  });

  it('normalizes thrown ApiResponseError using .errorCode/.statusCode/.requestId', async () => {
    mockedApiFetch.mockRejectedValueOnce(
      new ApiResponseError('Forbidden', { errorCode: 'FORBIDDEN', statusCode: 403, requestId: 'req-403' }),
    );
    const res = await fetchManagerAbsenteeReport();
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(403);
      expect(res.errorCode).toBe('FORBIDDEN');
    }
  });

  it('rejects malformed absentee report payload at boundary', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { unexpected: true },
      message: 'OK',
      requestId: 'req-2',
    });
    const res = await fetchManagerAbsenteeReport();
    expect(res.success).toBe(false);
    if (!res.success) expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
  });

  it('forwards idempotencyKey on POST/PATCH and validates export CSV', async () => {
    mockedApiFetch.mockResolvedValue({
      success: true,
      data: { ok: true, notifiedCount: 2 },
      message: 'Queued',
      requestId: 'req-3',
    });

    await notifyManagerAbsenteeParent('mem-101', '550e8400-e29b-41d4-a716-446655440001');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/absentee-report/mem-101/notify-parent',
      expect.objectContaining({ method: 'POST', idempotencyKey: '550e8400-e29b-41d4-a716-446655440001' }),
    );

    await sendManagerAbsenteeAlerts('550e8400-e29b-41d4-a716-446655440002');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/absentee-report/send-alerts',
      expect.objectContaining({ method: 'POST', idempotencyKey: '550e8400-e29b-41d4-a716-446655440002' }),
    );

    await setManagerAbsenteeExcusedLeave(
      'mem-101',
      { excused: true, leaveReason: 'Medical Leave', leaveDuration: '7 Days' },
      '550e8400-e29b-41d4-a716-446655440003',
    );
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/absentee-report/mem-101/excused-leave',
      expect.objectContaining({ method: 'PATCH', idempotencyKey: '550e8400-e29b-41d4-a716-446655440003' }),
    );

    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: { filename: 'absentees.csv', csv: 'a,b\n1,2', count: 1 },
      message: 'ok',
      requestId: 'req-exp',
    });
    const exp = await exportManagerAbsenteeReportCsv({ branchId: 'b-1', minDays: 5 });
    expect(exp.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenLastCalledWith(
      '/api/v1/manager/attendance/absentee-report/export-csv?branchId=b-1&minDays=5',
      { method: 'GET' },
    );
  });
});
