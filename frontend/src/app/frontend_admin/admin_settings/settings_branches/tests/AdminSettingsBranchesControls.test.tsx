import AdminSettingsBranchesPanel from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesPanel';
import en from '@/app/frontend_admin/admin_settings/settings_branches/locales/admin_settings_branches_en.json';
import { ADMIN_SETTINGS_BRANCHES_FIXTURES } from '@/app/frontend_admin/admin_settings/settings_branches/mocks/fixtures/admin_settings_branches.fixtures';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

function renderWithQueryClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    (en.ADMIN_BRANCHES as Record<string, string>)[key] ?? key,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

let mockBranchRows = [...ADMIN_SETTINGS_BRANCHES_FIXTURES];

vi.mock('@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api', () => ({
  fetchAdminSettingsBranchesEnvelope: vi.fn(async () => ({
    success: true,
    data: [...mockBranchRows],
    message: 'OK',
  })),
  upsertAdminSettingsBranchEnvelope: vi.fn(async (branchId: string, body: Record<string, unknown>) => {
    mockBranchRows = mockBranchRows.map((b) =>
      b.id === branchId
        ? {
            ...b,
            ...(typeof body.status === 'string'
              ? { status: body.status === 'INACTIVE' ? 'Inactive' : 'Active' }
              : {}),
            ...(typeof body.managerName === 'string' ? { manager: body.managerName } : {}),
            ...(typeof body.timingLabel === 'string' ? { timing: body.timingLabel } : {}),
            ...(typeof body.totalCapacity === 'number' ? { totalCapacity: body.totalCapacity } : {}),
            ...(typeof body.phone === 'string' ? { phone: body.phone } : {}),
            ...(typeof body.email === 'string' ? { email: body.email } : {}),
            ...(typeof body.address === 'string' ? { address: body.address } : {}),
          }
        : b,
    );
    return {
      success: true,
      data: {},
      message: 'Updated',
    };
  }),
}));

describe('Admin Settings Branches Controls', () => {
  afterEach(() => {
    mockBranchRows = [...ADMIN_SETTINGS_BRANCHES_FIXTURES];
    vi.clearAllMocks();
  });

  it('renders branches with address, timings, capacity and status badges', async () => {
    renderWithQueryClient(<AdminSettingsBranchesPanel />);

    expect((await screen.findAllByText('Downtown Central')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('North Hub').length).toBeGreaterThan(0);

    const editButtons = screen.getAllByRole('button', { name: /edit/i });
    expect(editButtons.length).toBeGreaterThan(0);

    const deactivateButtons = screen.getAllByRole('button', { name: /deactivate/i });
    expect(deactivateButtons.length).toBeGreaterThan(0);
  });

  it('toggles branch status between Active and Inactive when clicked', async () => {
    renderWithQueryClient(<AdminSettingsBranchesPanel />);

    const toggleBtn = await screen.findByTestId('admin-branch-toggle-BR-001');
    expect(toggleBtn).toBeDefined();
    expect(toggleBtn.textContent).toContain('Deactivate');

    fireEvent.click(toggleBtn);
    const confirmBtn = await screen.findByTestId('admin-branch-confirm-deactivate-btn');
    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(toggleBtn.textContent).toContain('Activate');
    });

    fireEvent.click(toggleBtn);
    await waitFor(() => {
      expect(toggleBtn.textContent).toContain('Deactivate');
    });
  });

  it('opens Edit Branch modal with prefilled data and saves updates', async () => {
    renderWithQueryClient(<AdminSettingsBranchesPanel />);

    const editBtn = await screen.findByTestId('admin-branch-edit-BR-001');
    fireEvent.click(editBtn);

    expect(screen.getByText('Edit Branch Details')).toBeDefined();

    const managerInput = screen.getByDisplayValue('Aarav Sharma');
    expect(managerInput).toBeDefined();

    fireEvent.change(managerInput, { target: { value: 'Vikram Singh' } });

    const saveBtn = screen.getByTestId('admin-save-branch-details-button');
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(screen.getAllByText('Vikram Singh').length).toBeGreaterThan(0);
    });
  });

  it('persists phone, email, and address overrides through Save Branch Details', async () => {
    const apiMod = await import('@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api');
    renderWithQueryClient(<AdminSettingsBranchesPanel />);

    const editBtn = await screen.findByTestId('admin-branch-edit-BR-001');
    fireEvent.click(editBtn);

    fireEvent.change(screen.getByPlaceholderText('e.g. +91 9876543210'), { target: { value: '+91 9998887776' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. central@library.org'), { target: { value: 'ops@branch.org' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. 123 Main Street, Central Plaza, City'), { target: { value: 'Sector 21, Plot 4' } });

    fireEvent.click(screen.getByTestId('admin-save-branch-details-button'));

    await waitFor(() => {
      expect(apiMod.upsertAdminSettingsBranchEnvelope).toHaveBeenCalledWith(
        'BR-001',
        expect.objectContaining({
          phone: '+91 9998887776',
          email: 'ops@branch.org',
          address: 'Sector 21, Plot 4',
        }),
        expect.any(String),
      );
    });
  });
});
