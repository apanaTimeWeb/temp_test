import {
  buildRecentScansQueryString,
  fetchManagerQrRecentScans,
  scanManagerAttendanceQr,
  verifyManagerAttendanceQr,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api';
import { MANAGER_ATTENDANCE_QR_SCANNER_SCENARIO_SCAN } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/mocks/scenarios/manager_attendance_qr_scanner.scenarios';
import { QrScannerRequestError } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerErrorHelpers';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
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

  it('forwards mandatory idempotencyKey and overrideEarly on QR scan POST and validates response', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_ATTENDANCE_QR_SCANNER_SCENARIO_SCAN,
      message: 'OK',
      requestId: 'req-1',
    });

    const res = await scanManagerAttendanceQr(
      { smartId: 'LIB-001', action: 'CHECK_IN', overrideEarly: true },
      'idem-qr-1',
    );
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/qr-scanner/scan',
      expect.objectContaining({
        method: 'POST',
        idempotencyKey: 'idem-qr-1',
        body: JSON.stringify({ smartId: 'LIB-001', action: 'CHECK_IN', overrideEarly: true }),
      }),
    );
  });

  it('supports POST /verify with mandatory idempotencyKey', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: MANAGER_ATTENDANCE_QR_SCANNER_SCENARIO_SCAN,
      message: 'OK',
      requestId: 'req-verify-1',
    });

    const res = await verifyManagerAttendanceQr({ smartId: 'LIB-001', action: 'AUTO' }, 'idem-verify-1');
    expect(res.success).toBe(true);
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/qr-scanner/verify',
      expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-verify-1' }),
    );
  });

  it('fetches recent QR scans with clamped limit and branchId', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: true,
      data: [
        {
          id: 'att-1',
          smartId: 'LIB-001',
          studentName: 'Rahul Sharma',
          seat: 'A-12',
          shift: 'Morning',
          action: 'CHECK_IN',
          inTime: '08:30',
        },
      ],
      message: 'OK',
      requestId: 'req-2',
    });

    const recent = await fetchManagerQrRecentScans({ branchId: 'br-1', limit: 500, page: 2 });
    expect(mockedApiFetch).toHaveBeenCalledWith(
      '/api/v1/manager/attendance/qr-scanner/recent?limit=100&branchId=br-1&page=2',
    );
    expect(recent).toHaveLength(1);
    expect(recent[0].smartId).toBe('LIB-001');
    expect(recent[0].action).toBe('CHECK_IN');
  });

  it('normalizes thrown ApiResponseError on scan POST and recent GET', async () => {
    mockedApiFetch.mockRejectedValueOnce(
      new ApiResponseError('Forbidden', { statusCode: 403, errorCode: 'FORBIDDEN', requestId: 'req-403' }),
    );
    const scanRes = await scanManagerAttendanceQr({ smartId: 'LIB-001', action: 'CHECK_IN' }, 'idem-403');
    expect(scanRes.success).toBe(false);
    if (!scanRes.success) {
      expect(scanRes.statusCode).toBe(403);
      expect(scanRes.errorCode).toBe('FORBIDDEN');
      expect(scanRes.message).toBe('Forbidden');
    }

    mockedApiFetch.mockRejectedValueOnce(
      new ApiResponseError('Boom', { statusCode: 500, errorCode: 'INTERNAL_ERROR' }),
    );
    const err = await fetchManagerQrRecentScans().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(QrScannerRequestError);
    expect((err as QrScannerRequestError).rawMessage).toBe('Boom');
  });

  it('clamps recent scans query limit cleanly', () => {
    expect(buildRecentScansQueryString({ limit: 0 })).toBe('limit=1');
    expect(buildRecentScansQueryString({ limit: 999 })).toBe('limit=100');
  });
});
