import { scanManagerAttendanceQr } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api';
import { MANAGER_ATTENDANCE_QR_SCANNER_SCENARIO_SCAN } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/mocks/scenarios/manager_attendance_qr_scanner.scenarios';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'test-idem-key',
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

describe('ManagerAttendanceQrScanner API Contract', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it('forwards mandatory idempotencyKey on QR scan POST and validates response', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_ATTENDANCE_QR_SCANNER_SCENARIO_SCAN,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await scanManagerAttendanceQr({ smartId: 'LIB-001', action: 'CHECK_IN' }, 'idem-qr-1');
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/qr-scanner/scan',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-qr-1' }),
    );
  });
});
