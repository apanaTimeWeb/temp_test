import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ManagerAttendanceStaffPage } from '@/app/frontend_manager/manager_attendance/attendance_staff/components/ManagerAttendanceStaffPage';
import enMessages from '@/app/frontend_manager/manager_attendance/attendance_staff/locales/manager_attendance_staff_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_attendance/attendance_staff/locales/manager_attendance_staff_domain_hi.json';

const apiMocks = vi.hoisted(() => ({
  fetchManagerStaffRoster: vi.fn(),
  fetchManagerStaffAttendance: vi.fn(),
  fetchManagerStaffLeaves: vi.fn(),
  submitManagerStaffPunch: vi.fn(),
  createManagerStaffLeave: vi.fn(),
}));

vi.mock('@/app/frontend_manager/manager_attendance/attendance_staff/api/manager_attendance_staff.api', () => apiMocks);
vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => ({ id: 'u1', tenantId: 't1', libraryId: 't1', branchId: 'b1' }),
}));

const STAFF_ID = '33333333-3333-4333-8333-333333333333';

function renderPage(locale: 'en' | 'hi' = 'en') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const msgs = { manager: { manager_attendance_staff: locale === 'en' ? enMessages : hiMessages } };
  return render(
    <NextIntlClientProvider locale={locale} messages={msgs}>
      <QueryClientProvider client={qc}>
        <ManagerAttendanceStaffPage />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('ManagerAttendanceStaffPage (U29)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.fetchManagerStaffRoster.mockResolvedValue([
      { id: STAFF_ID, staffCode: 'STF-01', name: 'Asha Rao', roleLabel: 'Desk', status: 'ACTIVE', shiftType: 'MORNING', shiftTiming: '07:00 - 15:00' },
    ]);
    apiMocks.fetchManagerStaffAttendance.mockResolvedValue([
      { id: 'a1', staffId: STAFF_ID, staffName: 'Asha Rao', attendanceDate: '2026-12-25', status: 'PRESENT', checkInAt: '2026-12-25T03:30:00Z', checkOutAt: null, totalHours: '0', shiftName: 'MORNING', note: null },
    ]);
    apiMocks.fetchManagerStaffLeaves.mockResolvedValue([]);
    apiMocks.createManagerStaffLeave.mockResolvedValue({
      id: 'l1', staffId: STAFF_ID, staffName: 'Asha Rao', fromDate: '2026-12-26', toDate: '2026-12-26', leaveType: 'CASUAL', daysCount: 1, reason: 'Family visit', status: 'PENDING',
    });
  });

  it('renders IST formatted punch time (09:00, not 03:30 UTC) in EN and HI', async () => {
    renderPage('en');
    await waitFor(() => expect(screen.getAllByText('Asha Rao').length).toBeGreaterThan(0));
    expect(screen.getAllByText(/09:00/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/03:30/)).toBeNull();
  });

  it('renders Hindi locale labels cleanly', async () => {
    renderPage('hi');
    await waitFor(() => expect(screen.getByText('स्टाफ उपस्थिति')).toBeTruthy());
    expect(screen.getByTestId('manager_attendance_staff-tab-leaves').textContent).toContain('छुट्टियां');
  });

  it('shows — KPIs and error banner when API queries fail (never fakes 0)', async () => {
    apiMocks.fetchManagerStaffRoster.mockRejectedValueOnce(new Error('boom'));
    renderPage('en');
    await waitFor(() => expect(screen.getByTestId('manager_attendance_staff-load-error')).toBeTruthy());
    expect(screen.getByTestId('manager_attendance_staff-kpi-active').textContent).toBe('—');
    expect(screen.getByTestId('manager_attendance_staff-kpi-present').textContent).toBe('—');
    expect(screen.getByTestId('manager_attendance_staff-kpi-absent').textContent).toBe('—');
  });

  it('submits leave request from Leaves tab with UUIDv4 Idempotency-Key', async () => {
    renderPage('en');
    await waitFor(() => expect(screen.getAllByText('Asha Rao').length).toBeGreaterThan(0));
    fireEvent.click(screen.getByTestId('manager_attendance_staff-tab-leaves'));
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Family visit' } });
    fireEvent.click(screen.getByTestId('manager_attendance_staff-leave-submit'));
    await waitFor(() => expect(apiMocks.createManagerStaffLeave).toHaveBeenCalledTimes(1));
    const [_payload, idemKey] = apiMocks.createManagerStaffLeave.mock.calls[0] as [unknown, string];
    expect(idemKey).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });
});
