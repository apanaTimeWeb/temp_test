import en from '@/app/frontend_admin/admin_seats/seats_management/locales/admin_seats_management_en.json';
import { AdminSeatsManagementPage } from '@/app/frontend_admin/admin_seats/seats_management/components/AdminSeatsManagementPage';
import { apiFetch } from '@/lib/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const SEAT_ID_1 = '33333333-3333-4333-8333-333333333333';
const SEAT_ID_2 = '44444444-4444-4444-8444-444444444444';
const SHIFT_ID_1 = '55555555-5555-4555-8555-555555555555';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string, values?: Record<string, string | number>) => {
    const raw = (en.ADMIN_SEATS as Record<string, string>)[key] ?? key;
    if (!values) return raw;
    return Object.entries(values).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), raw);
  },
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

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn(), createIdempotencyKey: () => 'idem-test-key' }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={qc}><AdminSeatsManagementPage /></QueryClientProvider>);
}

describe('AdminSeatsManagementPage integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it('loads paginated seats with branchName, assignedTo, and lastMaintenanceDate from API', async () => {
    const mockedFetch = vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>);
    mockedFetch.mockImplementation(async (url: unknown) => {
      const target = String(url);
      if (target.startsWith('/api/v1/admin/seats/shifts')) {
        return { success: true, message: 'OK', data: [{ id: SHIFT_ID_1, branchId: BRANCH_ID, name: 'Morning', startTime: '06:00', endTime: '12:00' }], requestId: 'req-s', statusCode: 200 };
      }
      if (target === '/api/v1/admin/seats?limit=100&page=1') {
        return {
          success: true, message: 'ADMIN.SEATS_LISTED',
          data: [{ id: SEAT_ID_1, branchId: BRANCH_ID, branchName: 'Downtown Central', seatCode: 'A-01', zoneLabel: 'Floor 1', status: 'OCCUPIED', assignedTo: 'Aarav Sharma', lastMaintenanceDate: '2026-12-10' }],
          meta: { page: 1, limit: 100, total: 2, totalPages: 2 }, requestId: 'req-1', statusCode: 200,
        };
      }
      return {
        success: true, message: 'ADMIN.SEATS_LISTED',
        data: [{ id: SEAT_ID_2, branchId: BRANCH_ID, branchName: 'Downtown Central', seatCode: 'A-02', zoneLabel: 'Floor 2', status: 'FREE', assignedTo: null, lastMaintenanceDate: '2026-12-12' }],
        meta: { page: 2, limit: 100, total: 2, totalPages: 2 }, requestId: 'req-2', statusCode: 200,
      };
    });

    renderPage();

    await waitFor(() => {
      expect(screen.getAllByText('A-01').length).toBeGreaterThan(0);
      expect(screen.getAllByText('A-02').length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('Aarav Sharma').length).toBeGreaterThan(0);
    expect(screen.getAllByText('2026-12-10').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId(`admin_seats-page-delete-${SEAT_ID_1}`).every((el) => el.hasAttribute('disabled'))).toBe(true);
    expect(screen.getAllByTestId(`admin_seats-page-delete-${SEAT_ID_2}`).every((el) => !el.hasAttribute('disabled'))).toBe(true);
    expect(mockedFetch).toHaveBeenCalledWith('/api/v1/admin/seats?limit=100&page=1', { method: 'GET' });
    expect(mockedFetch).toHaveBeenCalledWith('/api/v1/admin/seats?limit=100&page=2', { method: 'GET' });
  });

  it('creates a new seat with optional owner-local shift option and refreshes cleanly', async () => {
    const mockedFetch = vi.mocked(apiFetch as (...args: unknown[]) => Promise<unknown>);
    let listCalls = 0;
    mockedFetch.mockImplementation(async (url: unknown, init?: unknown) => {
      const target = String(url);
      const method = (init as { method?: string } | undefined)?.method ?? 'GET';
      if (target.startsWith('/api/v1/admin/seats/shifts')) {
        return { success: true, message: 'OK', data: [{ id: SHIFT_ID_1, branchId: BRANCH_ID, name: 'Morning', startTime: '06:00', endTime: '12:00' }], requestId: 'req-s', statusCode: 200 };
      }
      if (method === 'POST') {
        return { success: true, message: 'ADMIN.SEAT_CREATED', data: { id: SEAT_ID_1, branchId: BRANCH_ID, seatCode: 'B-09', status: 'FREE' }, requestId: 'req-create', statusCode: 201 };
      }
      listCalls += 1;
      return {
        success: true, message: 'ADMIN.SEATS_LISTED',
        data: listCalls === 1 ? [{ id: SEAT_ID_2, branchId: BRANCH_ID, branchName: 'Downtown Central', seatCode: 'A-02', status: 'FREE', assignedTo: null, lastMaintenanceDate: null }] : [],
        meta: { page: 1, limit: 100, total: listCalls === 1 ? 1 : 0, totalPages: 1 }, requestId: 'req-list', statusCode: 200,
      };
    });

    renderPage();
    await waitFor(() => expect(screen.getAllByText('A-02').length).toBeGreaterThan(0));

    fireEvent.click(screen.getByTestId('admin_seats-page-add-btn'));
    fireEvent.change(screen.getByPlaceholderText('A-01'), { target: { value: 'b-09' } });
    fireEvent.change(screen.getByTestId('admin-seat-form-shift'), { target: { value: SHIFT_ID_1 } });
    fireEvent.click(screen.getByTestId('admin-seat-form-submit'));

    await waitFor(() => {
      expect(mockedFetch).toHaveBeenCalledWith(
        '/api/v1/admin/seats',
        expect.objectContaining({
          method: 'POST',
          idempotencyKey: 'idem-test-key',
          body: JSON.stringify({ branchId: BRANCH_ID, seatCode: 'B-09', shiftId: SHIFT_ID_1, status: 'FREE' }),
        }),
      );
    });
  });
});
