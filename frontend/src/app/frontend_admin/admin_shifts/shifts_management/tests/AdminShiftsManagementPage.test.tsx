import { AdminShiftsManagementPage } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementPage';
import {
  createAdminShift,
  deleteAdminShift,
  fetchAdminShifts,
  updateAdminShift,
} from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.api';
import adminShellEn from '@/app/frontend_admin/admin_navigation/navigation_shell/locales/admin_shell_en.json';
import shiftsMgmtEn from '@/app/frontend_admin/admin_shifts/shifts_management/locales/admin_shifts_management_en.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

const messages = {
  ...adminShellEn,
  ...shiftsMgmtEn,
};

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/admin/admin_shifts/shifts_management',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/app/frontend_admin/lib/adminBranchContext', () => ({
  useAdminBranch: () => ({
    selectedBranchId: '22222222-2222-4222-8222-222222222222',
    selectedBranch: { id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch', code: 'MAIN' },
    branches: [{ id: '22222222-2222-4222-8222-222222222222', name: 'Main Branch', code: 'MAIN' }],
    isAllBranches: false,
  }),
}));

vi.mock('@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.api', () => ({
  fetchAdminShifts: vi.fn(async () => ({
    success: true,
    message: 'ADMIN.SHIFTS_LISTED',
    requestId: 'req-s-1',
    data: [
      {
        id: '33333333-3333-4333-8333-333333333333',
        libraryId: '11111111-1111-4111-8111-111111111111',
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'Main Branch',
        name: 'Morning Slot',
        startTime: '06:00',
        endTime: '12:00',
        monthlyFeeMinor: '0',
        currency: 'INR',
        capacity: 40,
        occupancy: 18,
        status: 'ACTIVE',
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ],
  })),
  createAdminShift: vi.fn(async (body: Record<string, unknown>) => ({
    success: true,
    message: 'CREATED',
    requestId: 'req-c-1',
    data: { id: '44444444-4444-4444-8444-444444444444', ...body, occupancy: 0, status: 'ACTIVE' },
  })),
  updateAdminShift: vi.fn(async () => ({
    success: true,
    message: 'UPDATED',
    requestId: 'req-u-1',
    data: {},
  })),
  deleteAdminShift: vi.fn(async () => ({
    success: true,
    message: 'DELETED',
    requestId: 'req-d-1',
    data: { deleted: true },
  })),
}));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <AdminShiftsManagementPage />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminShiftsManagementPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('loads shifts with explicit pagination, renders real ₹0 fee & occupancy, toggles status, and confirms soft delete', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Morning Slot' })).toBeTruthy();
    });

    expect(vi.mocked(fetchAdminShifts)).toHaveBeenCalledWith(
      '22222222-2222-4222-8222-222222222222',
      1,
      100,
    );
    expect(screen.getByText(/18 students/i)).toBeTruthy();
    expect(screen.getByText(/₹0\/mo/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(vi.mocked(updateAdminShift)).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(vi.mocked(updateAdminShift)).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    const dialogButtons = screen.getAllByRole('button', { name: 'Deactivate' });
    fireEvent.click(dialogButtons[dialogButtons.length - 1]!);
    await waitFor(() => {
      expect(vi.mocked(updateAdminShift)).toHaveBeenCalledWith(
        '33333333-3333-4333-8333-333333333333',
        { status: 'INACTIVE' },
        expect.any(String),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete shift Morning Slot' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());

    expect(screen.getByRole('button', { name: 'Delete Shift' })).toBeDisabled();
    expect(vi.mocked(deleteAdminShift)).not.toHaveBeenCalled();
  });

  it('creates a new shift with selected branchId UUID and minor-unit fee', async () => {
    renderPage();
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Morning Slot' })).toBeTruthy());

    fireEvent.click(screen.getByTestId('admin_shifts-page-control-add-shift'));
    fireEvent.change(screen.getByLabelText(/Shift Title/i), { target: { value: 'Evening Focus' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Shift/i }));

    await waitFor(() => {
      expect(vi.mocked(createAdminShift)).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: '22222222-2222-4222-8222-222222222222',
          name: 'Evening Focus',
          startTime: '06:00',
          endTime: '12:00',
          capacity: 0,
          monthlyFeeMinor: 70000,
        }),
        expect.any(String),
      );
    });
  });

  it('reveals optional custom slot limit input only when checkbox is ticked', async () => {
    renderPage();
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Morning Slot' })).toBeTruthy());

    fireEvent.click(screen.getByTestId('admin_shifts-page-control-add-shift'));
    expect(screen.queryByTestId('admin_shifts_management-add-capacity-input')).toBeNull();

    fireEvent.click(screen.getByTestId('admin_shifts_management-add-custom-capacity-toggle'));
    const input = screen.getByTestId('admin_shifts_management-add-capacity-input') as HTMLInputElement;
    expect(input).toBeTruthy();
    fireEvent.change(input, { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/Shift Title/i), { target: { value: 'Night Cap' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Shift/i }));

    await waitFor(() => {
      expect(vi.mocked(createAdminShift)).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Night Cap', capacity: 30 }),
        expect.any(String),
      );
    });
  });
});
