import ManagerAttendanceAbsenteeReportPage from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeReportPage';
import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIOS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/mocks/scenarios/manager_attendance_absentee_report.scenarios';
import { ManagerAttendanceAbsenteeReportHarness } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/tests/harness/ManagerAttendanceAbsenteeReportHarness';
import * as apiModule from '@/lib/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: vi.fn(() => '550e8400-e29b-41d4-a716-446655440456'),
}));

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(() => ({ id: 'u_mgr_1', role: 'manager', tenantId: 't_1', branchId: 'b_1' })),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('ManagerAttendanceAbsenteeReportPage', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
    window.history.replaceState(null, '', '/');
    vi.spyOn(window, 'open').mockImplementation(() => null);
  });

  it('renders populated records in EN and HI with masked phone PII', async () => {
    mockApiFetch.mockResolvedValue(MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIOS.ACTIVE_RECORDS);

    const { unmount } = render(
      <ManagerAttendanceAbsenteeReportHarness locale="en">
        <ManagerAttendanceAbsenteeReportPage />
      </ManagerAttendanceAbsenteeReportHarness>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Aarav Sharma').length).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.getByText('Server CSV')).toBeDefined();
    unmount();

    render(
      <ManagerAttendanceAbsenteeReportHarness locale="hi">
        <ManagerAttendanceAbsenteeReportPage />
      </ManagerAttendanceAbsenteeReportHarness>,
    );

    await waitFor(() => {
      expect(screen.getByText('सर्वर CSV')).toBeDefined();
    });
  });

  it('renders safe localized error on 500 without leaking raw message', async () => {
    mockApiFetch.mockResolvedValue({
      success: false,
      statusCode: 500,
      errorCode: 'INTERNAL_SERVER_ERROR',
      requestId: 'req_500',
      message: 'SELECT secret FROM db failed',
      data: null,
    });

    render(
      <ManagerAttendanceAbsenteeReportHarness>
        <ManagerAttendanceAbsenteeReportPage />
      </ManagerAttendanceAbsenteeReportHarness>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeDefined();
    });
    expect(screen.queryByText(/secret/)).toBeNull();
    expect(screen.getByText('Server error occurred while loading absentee report.')).toBeDefined();
  });

  it('sends pure UUIDv4 Idempotency-Key (never targetId:uuid) on notify parent', async () => {
    mockApiFetch
      .mockResolvedValueOnce(MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIOS.ACTIVE_RECORDS)
      .mockResolvedValueOnce({
        success: true,
        statusCode: 200,
        requestId: 'req_notify',
        message: 'ok',
        data: { ok: true },
      })
      .mockResolvedValueOnce(MANAGER_ATTENDANCE_ABSENTEE_REPORT_SCENARIOS.ACTIVE_RECORDS);

    render(
      <ManagerAttendanceAbsenteeReportHarness>
        <ManagerAttendanceAbsenteeReportPage />
      </ManagerAttendanceAbsenteeReportHarness>,
    );

    await waitFor(() => {
      expect(screen.getAllByLabelText(/Send WhatsApp alert to parent of Aarav Sharma/).length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByLabelText(/Send WhatsApp alert to parent of Aarav Sharma/)[0]);

    await waitFor(() => {
      const postCall = mockApiFetch.mock.calls.find(
        (c) => typeof c[1] === 'object' && c[1]?.method === 'POST',
      );
      expect(postCall).toBeDefined();
      expect(postCall?.[1]?.idempotencyKey).toMatch(UUID_V4_RE);
    });
  });
});
