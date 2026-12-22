import ManagerAttendanceDailyPage from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyPage';
import { MANAGER_ATTENDANCE_DAILY_SCENARIOS } from '@/app/frontend_manager/manager_attendance/attendance_daily/mocks/scenarios/manager_attendance_daily.scenarios';
import { ManagerAttendanceDailyHarness } from '@/app/frontend_manager/manager_attendance/attendance_daily/tests/harness/ManagerAttendanceDailyHarness';
import * as apiModule from '@/lib/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: vi.fn(() => '550e8400-e29b-41d4-a716-446655440789'),
}));

vi.mock('@/lib/auth', () => ({
  getCurrentUser: vi.fn(() => ({ id: 'u_mgr_1', role: 'manager', tenantId: 't_1', branchId: 'b_1' })),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('ManagerAttendanceDailyPage', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('renders populated roster in EN and HI locales', async () => {
    mockApiFetch.mockResolvedValue(MANAGER_ATTENDANCE_DAILY_SCENARIOS.ACTIVE_RECORDS);

    const { unmount } = render(
      <ManagerAttendanceDailyHarness locale="en">
        <ManagerAttendanceDailyPage />
      </ManagerAttendanceDailyHarness>,
    );

    await waitFor(() => {
      expect(screen.getByText('Aarav Sharma')).toBeDefined();
    });
    expect(screen.getByText('Server CSV')).toBeDefined();
    unmount();

    render(
      <ManagerAttendanceDailyHarness locale="hi">
        <ManagerAttendanceDailyPage />
      </ManagerAttendanceDailyHarness>,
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
      message: 'SELECT secret_col FROM attendance crashed',
      data: null,
    });

    render(
      <ManagerAttendanceDailyHarness>
        <ManagerAttendanceDailyPage />
      </ManagerAttendanceDailyHarness>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeDefined();
    });
    expect(screen.queryByText(/secret_col/)).toBeNull();
    expect(screen.getByText('Server error occurred while loading daily attendance.')).toBeDefined();
  });

  it('sends pure UUIDv4 Idempotency-Key on bulk save', async () => {
    mockApiFetch
      .mockResolvedValueOnce(MANAGER_ATTENDANCE_DAILY_SCENARIOS.ACTIVE_RECORDS)
      .mockResolvedValueOnce({
        success: true,
        statusCode: 200,
        requestId: 'req_save',
        message: 'ok',
        data: { updatedCount: 2 },
      })
      .mockResolvedValueOnce(MANAGER_ATTENDANCE_DAILY_SCENARIOS.ACTIVE_RECORDS);

    render(
      <ManagerAttendanceDailyHarness>
        <ManagerAttendanceDailyPage />
      </ManagerAttendanceDailyHarness>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('manager-engagement-attendance-save')).toBeDefined();
    });

    fireEvent.click(screen.getByTestId('manager-engagement-attendance-save'));

    await waitFor(() => {
      const postCall = mockApiFetch.mock.calls.find(
        (c) => typeof c[1] === 'object' && c[1]?.method === 'POST',
      );
      expect(postCall).toBeDefined();
      expect(postCall?.[1]?.idempotencyKey).toMatch(UUID_V4_RE);
    });
  });
});
