import { AdminStaffAttendancePage } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendancePage';
import {
  decideAdminStaffLeave,
  fetchAdminStaffAttendance,
  regularizeAdminStaffAttendance,
} from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.api';
import { AdminStaffAttendanceHarness } from '@/app/frontend_admin/admin_staff/staff_attendance/tests/harness/AdminStaffAttendanceHarness';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/admin/admin_staff/staff_attendance',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/app/frontend_admin/lib/adminBranchContext', () => ({
  useAdminBranch: () => ({
    selectedBranchId: '22222222-2222-4222-8222-222222222222',
    selectedBranch: { id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch' },
    isAllBranches: false,
  }),
}));

vi.mock('@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.api', () => ({
  fetchAdminStaffAttendance: vi.fn(async () => ({
    success: true,
    message: 'OK',
    data: [
      {
        id: 'att-uuid-1',
        libraryId: '11111111-1111-4111-8111-111111111111',
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'Main Branch',
        staffId: '33333333-3333-4333-8333-333333333333',
        staffName: 'Asha Rao',
        role: 'Branch Manager',
        attendanceDate: '2026-12-15',
        shiftType: 'MORNING',
        shiftTiming: '07:00 AM - 03:00 PM',
        totalHours: '8.25',
        status: 'LATE',
        checkInAt: '2026-12-15T07:20:00.000Z',
        checkOutAt: '2026-12-15T15:35:00.000Z',
        regularizationNote: 'Traffic delay verified',
      },
    ],
  })),
  fetchAdminStaffRoster: vi.fn(async () => ({ success: true, message: 'OK', data: [] })),
  fetchAdminStaffLeaves: vi.fn(async () => ({
    success: true,
    message: 'OK',
    data: [
      {
        id: 'leave-uuid-1',
        libraryId: '11111111-1111-4111-8111-111111111111',
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'Main Branch',
        staffId: '33333333-3333-4333-8333-333333333333',
        staffName: 'Asha Rao',
        role: 'Branch Manager',
        fromDate: '2026-12-20',
        toDate: '2026-12-21',
        leaveType: 'EMERGENCY',
        daysCount: 2,
        reason: 'Urgent medical checkup',
        status: 'PENDING',
      },
    ],
  })),
  fetchAdminStaffAttendanceStaffOptions: vi.fn(async () => ({ success: true, message: 'OK', data: [] })),
  fetchAdminStaffAttendanceShiftOptions: vi.fn(async () => ({ success: true, message: 'OK', data: [] })),
  regularizeAdminStaffAttendance: vi.fn(async () => ({ success: true, message: 'OK', data: {} })),
  decideAdminStaffLeave: vi.fn(async () => ({ success: true, message: 'OK', data: {} })),
}));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminStaffAttendanceHarness>
        <AdminStaffAttendancePage />
      </AdminStaffAttendanceHarness>
    </QueryClientProvider>,
  );
}

describe('AdminStaffAttendance Live API Integration', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes backend checkInAt, checkOutAt, totalHours string, and submits regularized clock-in/out ISO timestamps', async () => {
    renderPage();

    expect((await screen.findAllByText('Asha Rao')).length).toBeGreaterThan(0);
    const table = within(screen.getByRole('table'));
    const fmtLocal = (iso: string) => {
      const d = new Date(iso);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    };
    expect(table.getByText(fmtLocal('2026-12-15T07:20:00.000Z'))).toBeTruthy();
    expect(table.getByText(fmtLocal('2026-12-15T15:35:00.000Z'))).toBeTruthy();
    expect(table.getByText('8.25 hrs')).toBeTruthy();

    expect(vi.mocked(fetchAdminStaffAttendance)).toHaveBeenCalledWith(
      '22222222-2222-4222-8222-222222222222',
      undefined,
      1,
      100,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    await waitFor(() => {
      const lastCall = vi.mocked(fetchAdminStaffAttendance).mock.calls.at(-1);
      expect(lastCall?.[0]).toBe('22222222-2222-4222-8222-222222222222');
      expect(typeof lastCall?.[1]).toBe('string');
      expect(lastCall?.[2]).toBe(1);
      expect(lastCall?.[3]).toBe(100);
    });

    fireEvent.click(screen.getByRole('button', { name: 'All Dates' }));
    await waitFor(() => expect(screen.getAllByText('Asha Rao').length).toBeGreaterThan(0));

    fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: 'Regularize Punch' }));
    fireEvent.change(screen.getByPlaceholderText(/biometric sensor timeout/i), {
      target: { value: 'Approved shift adjustment' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Regularization' }));

    await waitFor(() => {
      expect(vi.mocked(regularizeAdminStaffAttendance)).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: '22222222-2222-4222-8222-222222222222',
          staffId: '33333333-3333-4333-8333-333333333333',
          attendanceDate: '2026-12-15',
          regularizationNote: 'Approved shift adjustment',
          checkInAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
          checkOutAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
        }),
        expect.any(String),
      );
    });
  });

  it('normalizes backend fromDate/toDate and EMERGENCY leave type and persists leave decision', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: 'Leave Requests' }));
    expect(await screen.findByText('Urgent medical checkup')).toBeTruthy();
    expect(screen.getAllByText(/2026-12-20 to 2026-12-21/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: 'Approve' })[0]);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Approve Leave Request?');
    expect(vi.mocked(decideAdminStaffLeave)).not.toHaveBeenCalled();
    const confirmBtn = Array.from(dialog.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Approve');
    expect(confirmBtn).toBeTruthy();
    fireEvent.click(confirmBtn!);
    await waitFor(() => {
      expect(vi.mocked(decideAdminStaffLeave)).toHaveBeenCalledWith(
        'leave-uuid-1',
        'APPROVED',
        expect.any(String),
      );
    });
  });
});
