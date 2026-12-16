import { AdminShiftsShiftGapPage } from '@/app/frontend_admin/admin_shifts/shifts_gap/components/AdminShiftsGapShiftGapPage';
import { fetchAdminShiftsGap } from '@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.api';
import shiftsGapEn from '@/app/frontend_admin/admin_shifts/shifts_gap/locales/admin_shifts_gap_en.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/admin/admin_shifts/shifts_gap',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider', () => ({
  useAdminBranch: () => ({
    selectedBranchId: '22222222-2222-4222-8222-222222222222',
    selectedBranch: { id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch' },
    isAllBranches: false,
  }),
}));

vi.mock('@/app/frontend_admin/admin_shifts/shifts_gap/api/admin_shifts_gap.api', () => ({
  fetchAdminShiftsGap: vi.fn(async () => ({
    success: true,
    message: 'ADMIN.SHIFTS_GAP_RETRIEVED',
    requestId: 'req-gap-1',
    data: [
      {
        shiftId: 'shift-1',
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'Main Branch',
        shiftName: 'Early Bird Batch',
        startTime: '05:30',
        endTime: '09:30',
        capacity: 50,
        occupiedSeats: 20,
        vacantSeats: 30,
        occupancyPercent: 40,
        monthlyPriceMinor: '150000',
        currency: 'INR',
      },
      {
        shiftId: 'shift-2',
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'Main Branch',
        shiftName: 'Night Owl',
        startTime: '20:00',
        endTime: '23:30',
        capacity: 40,
        occupiedSeats: 36,
        vacantSeats: 4,
        occupancyPercent: 90,
        monthlyPriceMinor: '120000',
        currency: 'INR',
      },
    ],
  })),
}));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <NextIntlClientProvider locale="en" messages={shiftsGapEn}>
      <QueryClientProvider client={client}>
        <AdminShiftsShiftGapPage />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminShiftsShiftGapPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('loads shift gap analytics with explicit pagination and filters custom DB shift names across cards and table', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Early Bird Batch Shift' })).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'Night Owl Shift' })).toBeTruthy();
    });

    expect(vi.mocked(fetchAdminShiftsGap)).toHaveBeenCalledWith(
      '22222222-2222-4222-8222-222222222222',
      1,
      100,
    );

    expect(screen.getAllByText(/05:30\s+–\s+09:30/).length).toBeGreaterThan(0);

    const filterSelect = screen.getByTestId('admin_shifts-page-control-001') as HTMLSelectElement;
    fireEvent.change(filterSelect, { target: { value: 'Early Bird Batch' } });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Early Bird Batch Shift' })).toBeTruthy();
      expect(screen.queryByRole('heading', { name: 'Night Owl Shift' })).toBeNull();
    });

    expect(screen.queryByText('Night Owl')).toBeNull();
  });
});
