import { AdminStaffAttendancePage } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendancePage';
import {
  ADMIN_STAFF_ATTENDANCE_FIXTURES,
  ADMIN_STAFF_LEAVE_REQUEST_FIXTURES,
  ADMIN_STAFF_ROSTER_FIXTURES,
} from '@/app/frontend_admin/admin_staff/staff_attendance/mocks/fixtures/admin_staff_attendance.fixtures';
import { AdminStaffAttendanceHarness } from '@/app/frontend_admin/admin_staff/staff_attendance/tests/harness/AdminStaffAttendanceHarness';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent,render,screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach,describe,expect,it,vi } from 'vitest';

function renderWithQueryClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

vi.mock('@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.api', () => ({
  fetchAdminStaffAttendance: vi.fn(async () => ({ success: true, data: ADMIN_STAFF_ATTENDANCE_FIXTURES, message: 'OK' })),
  fetchAdminStaffRoster: vi.fn(async () => ({ success: true, data: ADMIN_STAFF_ROSTER_FIXTURES, message: 'OK' })),
  fetchAdminStaffLeaves: vi.fn(async () => ({ success: true, data: ADMIN_STAFF_LEAVE_REQUEST_FIXTURES, message: 'OK' })),
  fetchAdminStaffAttendanceStaffOptions: vi.fn(async () => ({
    success: true,
    data: [{ id: '33333333-3333-4333-8333-333333333333', branchId: '22222222-2222-4222-8222-222222222222', name: 'Vikramaditya Sharma', staffCode: 'STF-MGR-01', roleLabel: 'Branch Manager' }],
    message: 'OK',
  })),
  fetchAdminStaffAttendanceShiftOptions: vi.fn(async () => ({
    success: true,
    data: [
      { id: 'sh-1', branchId: 'BR-001', name: 'Morning Shift', startTime: '07:00 AM', endTime: '03:00 PM', timing: '07:00 AM - 03:00 PM', active: true },
      { id: 'sh-2', branchId: 'BR-001', name: 'Evening Shift', startTime: '03:00 PM', endTime: '11:00 PM', timing: '03:00 PM - 11:00 PM', active: true },
      { id: 'sh-3', branchId: 'BR-001', name: 'Night Shift', startTime: '11:00 PM', endTime: '07:00 AM', timing: '11:00 PM - 07:00 AM', active: true },
    ],
    message: 'OK',
  })),
  regularizeAdminStaffAttendance: vi.fn(async () => ({ success: true, data: {}, message: 'OK' })),
  decideAdminStaffLeave: vi.fn(async () => ({ success: true, data: {}, message: 'OK' })),
}));

describe('AdminStaffAttendanceRegressionSuite', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });
  it('renders page header, KPI cards, and default attendance table', async () => {
    renderWithQueryClient(
      <AdminStaffAttendanceHarness>
        <AdminStaffAttendancePage />
      </AdminStaffAttendanceHarness>
    );

    expect(screen.getByText('Staff Attendance & Duty Shifts')).toBeDefined();
    expect(screen.getByText('Total Staff')).toBeDefined();
    expect(screen.getByText('Present On Duty')).toBeDefined();
    expect(screen.getByText('Attendance Rate')).toBeDefined();

    // Vikramaditya Sharma is present by default
    expect((await screen.findAllByText('Vikramaditya Sharma')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Branch Manager').length).toBeGreaterThan(0);
  });

  it('switches between Daily Attendance Logs and Shift Duty Roster tabs', async () => {
    renderWithQueryClient(
      <AdminStaffAttendanceHarness>
        <AdminStaffAttendancePage />
      </AdminStaffAttendanceHarness>
    );

    const rosterTabBtn = screen.getByRole('tab', { name: 'Shift Duty Roster' });
    fireEvent.click(rosterTabBtn);

    // Should display shift definitions
    expect(await screen.findByText('Morning Shift')).toBeDefined();
    expect(screen.getByText('Evening Shift')).toBeDefined();
    expect(screen.getByText('Night Shift')).toBeDefined();
  });

  it('filters attendance records when searching by name', async () => {
    renderWithQueryClient(
      <AdminStaffAttendanceHarness>
        <AdminStaffAttendancePage />
      </AdminStaffAttendanceHarness>
    );

    await screen.findAllByText('Vikramaditya Sharma');
    const searchInput = screen.getByPlaceholderText('Search by staff name, ID, or role...');
    fireEvent.change(searchInput, { target: { value: 'Pooja' } });

    expect(screen.getAllByText('Pooja Verma').length).toBeGreaterThan(0);
    expect(screen.queryByText('Vikramaditya Sharma')).toBeNull();
  });

  it('opens and closes the regularize punch dialog', async () => {
    renderWithQueryClient(
      <AdminStaffAttendanceHarness>
        <AdminStaffAttendancePage />
      </AdminStaffAttendanceHarness>
    );

    const regularizeButtons = await screen.findAllByRole('button', { name: 'Regularize Punch' });
    fireEvent.click(regularizeButtons[0]);

    expect(screen.getByText('Regularize Staff Punch / Leave')).toBeDefined();
    expect(screen.getByText('Reason for Regularization')).toBeDefined();

    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelBtn);

    expect(screen.queryByText('Regularize Staff Punch / Leave')).toBeNull();
  });

  it('switches to leave requests tab and renders leave applications', async () => {
    renderWithQueryClient(
      <AdminStaffAttendanceHarness>
        <AdminStaffAttendancePage />
      </AdminStaffAttendanceHarness>
    );

    const leavesTab = screen.getByRole('tab', { name: 'Leave Requests' });
    fireEvent.click(leavesTab);

    expect(await screen.findByText("Attending sister's wedding in Jaipur.")).toBeDefined();
    const approveButtons = screen.getAllByRole('button', { name: 'Approve' });
    expect(approveButtons.length).toBeGreaterThan(0);
  });

  it('renders live shift options from API instead of hardcoded shift values in the filter', async () => {
    renderWithQueryClient(
      <AdminStaffAttendanceHarness>
        <AdminStaffAttendancePage />
      </AdminStaffAttendanceHarness>
    );
    expect(await screen.findByRole('option', { name: 'Morning Shift (07:00 AM - 03:00 PM)' })).toBeDefined();
    expect(screen.getByRole('option', { name: 'Evening Shift (03:00 PM - 11:00 PM)' })).toBeDefined();
    expect(screen.getByRole('option', { name: 'Night Shift (11:00 PM - 07:00 AM)' })).toBeDefined();
  });
});
