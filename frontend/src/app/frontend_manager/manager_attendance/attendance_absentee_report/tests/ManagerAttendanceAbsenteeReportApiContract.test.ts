import {
  fetchManagerAbsenteeReport,
  notifyManagerAbsenteeParent,
  sendManagerAbsenteeAlerts,
  setManagerAbsenteeExcusedLeave,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIO_LIST } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/mocks/scenarios/manager_attendance_absentee_report.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerAttendanceAbsenteeReport API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('validates absentee report list with Zod', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIO_LIST,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await fetchManagerAbsenteeReport();
    expect(res.success).toBe(true);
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
    if (!res.success) {
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('forwards mandatory idempotencyKey on parent notify and bulk alerts POSTs', async () => {
    mockedApiFetch.mockResolvedValue({
      success: true,
      data: { ok: true },
      message: 'Queued',
      requestId: 'req-3',
    });

    await notifyManagerAbsenteeParent('mem-101', 'idem-notify-1');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/absentee-report/mem-101/notify-parent',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-notify-1' }),
    );

    await sendManagerAbsenteeAlerts('idem-bulk-1');
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/absentee-report/send-alerts',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-bulk-1' }),
    );

    await setManagerAbsenteeExcusedLeave(
      'mem-101',
      { excused: true, leaveReason: 'Medical Leave', leaveDuration: '7 Days' },
      'idem-excused-1',
    );
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/absentee-report/mem-101/excused-leave',
      expect.objectContaining({ method: 'PATCH', idempotencyKey: 'idem-excused-1' }),
    );
  });
});
