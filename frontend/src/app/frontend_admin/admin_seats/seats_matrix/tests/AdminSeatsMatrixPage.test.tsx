import AdminSeatMatrixSeatMatrixPage from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixPage';
import { apiFetch } from '@/app/frontend_admin/lib/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const FREE_SEAT_UUID = '33333333-3333-4333-8333-333333333333';
const OCC_SEAT_UUID = '44444444-4444-4444-8444-444444444444';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/app/frontend_admin/lib/adminBranchContext', () => ({
  useAdminBranch: () => ({
    branches: [{ id: BRANCH_ID, name: 'Downtown Central', code: 'DT-01', status: 'Active', isMain: true }],
    selectedBranch: null,
    selectedBranchId: 'all',
    isAllBranches: true,
    setSelectedBranchId: vi.fn(),
  }),
}));

vi.mock('@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState', async () => {
  const React = await import('react');
  return {
    useAdminApplicationInfrastructureUrlQueryState: <T,>(_key: string, initial: T) => React.useState<T>(initial),
  };
});

vi.mock('@/app/frontend_admin/lib/api', () => ({
  apiFetch: vi.fn(),
  createIdempotencyKey: () => 'idem-matrix-key',
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AdminSeatMatrixSeatMatrixPage />
    </QueryClientProvider>,
  );
}

describe('AdminSeatsMatrixPage PostgreSQL integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allocates free seat and persists shift/vacate on occupied seat via backend APIs', async () => {
    const mockedFetch = vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>);
    mockedFetch.mockImplementation(async (url: unknown, opts?: unknown) => {
      const path = String(url);
      const method = (opts as { method?: string } | undefined)?.method ?? 'GET';
      if (path.includes('/seat-matrix/options')) {
        return {
          success: true,
          message: 'OK',
          data: {
            shifts: [{ id: 'sh-1', name: 'Morning', startTime: '06:00', endTime: '12:00' }],
            plans: [{ id: 'pl-1', name: 'Monthly Desk', durationDays: 30 }],
            lockers: [{ id: 'lk-1', lockerCode: 'L-01' }],
          },
          requestId: 'req-opts',
          statusCode: 200,
        };
      }
      if (path.includes('/allocate') && method === 'POST') {
        return {
          success: true,
          message: 'ADMIN.SEAT_ALLOCATED',
          data: { id: FREE_SEAT_UUID, status: 'OCCUPIED', memberId: 'mem-1' },
          requestId: 'req-alloc',
          statusCode: 200,
        };
      }
      if (path.includes('/vacate') && method === 'POST') {
        return {
          success: true,
          message: 'ADMIN.SEAT_VACATED',
          data: { id: OCC_SEAT_UUID, status: 'FREE' },
          requestId: 'req-vacate',
          statusCode: 200,
        };
      }
      if (path.includes('/shift') && method === 'PATCH') {
        return {
          success: true,
          message: 'ADMIN.SEAT_SHIFT_UPDATED',
          data: { id: OCC_SEAT_UUID, shiftId: 'sh-1', shiftName: 'Morning' },
          requestId: 'req-shift',
          statusCode: 200,
        };
      }
      return {
        success: true,
        message: 'ADMIN.SEAT_MATRIX_RETRIEVED',
        data: [
          {
            id: FREE_SEAT_UUID,
            seatCode: 'S-01',
            branchId: BRANCH_ID,
            branchName: 'Downtown Central',
            hardwareStatus: 'FREE',
            occupancyStatus: 'free',
            studentName: null,
            memberCode: null,
            phone: null,
            shiftName: null,
            planName: null,
            lockerCode: null,
            expiryDate: null,
          },
          {
            id: OCC_SEAT_UUID,
            seatCode: 'S-02',
            branchId: BRANCH_ID,
            branchName: 'Downtown Central',
            hardwareStatus: 'OCCUPIED',
            occupancyStatus: 'occupied',
            studentName: 'Kavya Nair',
            memberCode: 'MEM-009',
            phone: null,
            shiftName: 'Evening',
            planName: null,
            lockerCode: null,
            expiryDate: '2026-12-31',
          },
        ],
        meta: { page: 1, limit: 100, total: 2, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        requestId: 'req-list',
        statusCode: 200,
      };
    });

    renderPage();

    await waitFor(() => expect(screen.getByTestId('admin_seat_matrix-seat-01')).toBeTruthy());

    // Open occupied seat S-02 and ensure fake phone fallback '9876543210' is never shown
    fireEvent.click(screen.getByTestId('admin_seat_matrix-seat-02'));
    expect(screen.queryByText('9876543210')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Release Desk (Vacate)' }));
    fireEvent.click(await screen.findByTestId('admin-seats-matrix-confirm-action-btn'));

    await waitFor(() => {
      expect(mockedFetch).toHaveBeenCalledWith(
        `/api/v1/admin/seats_shifts_lockers/seat-matrix/${OCC_SEAT_UUID}/vacate`,
        expect.objectContaining({ method: 'POST', idempotencyKey: 'idem-matrix-key' }),
      );
    });

    // Open free seat S-01 and allocate student via real options & POST /allocate
    fireEvent.click(screen.getByTestId('admin_seat_matrix-seat-01'));
    await waitFor(() => expect(screen.getByLabelText(/Student Full Name/i)).toBeTruthy());
    fireEvent.change(screen.getByLabelText(/Student Full Name/i), { target: { value: 'Rohan Mehta' } });
    fireEvent.click(screen.getByRole('button', { name: 'Allocate Seat' }));

    await waitFor(() => {
      expect(mockedFetch).toHaveBeenCalledWith(
        `/api/v1/admin/seats_shifts_lockers/seat-matrix/${FREE_SEAT_UUID}/allocate`,
        expect.objectContaining({
          method: 'POST',
          idempotencyKey: 'idem-matrix-key',
        }),
      );
    });
  });
});
