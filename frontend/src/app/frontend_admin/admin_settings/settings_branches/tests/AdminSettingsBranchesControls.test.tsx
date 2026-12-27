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
let mockQuota = {
  used: 2,
  limit: 3,
  remaining: 1,
  isUnlimited: false,
  isExceeded: false,
  subscriptionStatus: 'TRIAL',
  planName: 'Professional Tier',
};

vi.mock('@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api', () => ({
  fetchAdminSettingsBranchesEnvelope: vi.fn(async () => ({
    success: true,
    data: [...mockBranchRows],
    message: 'OK',
  })),
  fetchAdminSettingsBranchQuotaEnvelope: vi.fn(async () => ({
    success: true,
    data: { ...mockQuota },
    message: 'OK',
  })),
  fetchAdminSettingsBranchManagerOptionsEnvelope: vi.fn(async () => ({
    success: true,
    data: [
      { id: 'staff-1', name: 'Vikram Singh', roleLabel: 'Manager', branchId: 'BR-001', status: 'ACTIVE' },
      { id: 'staff-2', name: 'Priya Nair', roleLabel: 'Assistant Manager', branchId: 'BR-002', status: 'ACTIVE' },
    ],
    message: 'OK',
  })),
  createAdminSettingsBranchEnvelope: vi.fn(async (body: Record<string, unknown>) => {
    const created = {
      id: 'BR-NEW-001',
      name: String(body.name ?? ''),
      code: String(body.code ?? 'BR-AUTO01'),
      city: String(body.city ?? ''),
      manager: String(body.managerName ?? '—'),
      phone: String(body.phone ?? '—'),
      email: String(body.email ?? '—'),
      address: String(body.address ?? '—'),
      timing: String(body.timingLabel ?? '—'),
      totalCapacity: Number(body.totalCapacity ?? 0),
      status: body.status === 'INACTIVE' ? 'Inactive' as const : 'Active' as const,
    };
    mockBranchRows = [...mockBranchRows, created];
    mockQuota = { ...mockQuota, used: mockQuota.used + 1, remaining: Math.max(0, (mockQuota.limit ?? 3) - (mockQuota.used + 1)) };
    return {
      success: true,
      data: created,
      message: 'Created',
    };
  }),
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
    mockQuota = {
      used: 2,
      limit: 3,
      remaining: 1,
      isUnlimited: false,
      isExceeded: false,
      subscriptionStatus: 'TRIAL',
      planName: 'Professional Tier',
    };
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

  it('opens Edit Branch modal with manager selector preserving legacy custom value and saves updates', async () => {
    renderWithQueryClient(<AdminSettingsBranchesPanel />);

    const editBtn = await screen.findByTestId('admin-branch-edit-BR-001');
    fireEvent.click(editBtn);

    expect(screen.getByText('Edit Branch Details')).toBeDefined();

    const managerSelect = screen.getByLabelText(/Assigned Manager/i) as HTMLSelectElement;
    expect(managerSelect.tagName).toBe('SELECT');
    expect(managerSelect.value).toBe('Aarav Sharma');

    await waitFor(() => {
      expect(screen.getByRole('option', { name: /Vikram Singh/i })).toBeDefined();
    });
    expect(screen.getByRole('option', { name: /Aarav Sharma \(Current \/ Unlinked\)/i })).toBeDefined();

    fireEvent.change(managerSelect, { target: { value: 'Vikram Singh' } });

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

  it('creates a new branch within plan quota, validates required fields, and blocks when quota reached or suspended', async () => {
    const apiMod = await import('@/app/frontend_admin/admin_settings/settings_branches/api/admin_settings_branches.api');
    const first = renderWithQueryClient(<AdminSettingsBranchesPanel />);

    const badge = await screen.findByTestId('admin-branch-quota-badge');
    expect(badge.textContent).toContain('2 / 3');

    const addBtn = screen.getByTestId('admin-add-branch-button');
    expect(addBtn).not.toBeDisabled();
    fireEvent.click(addBtn);

    expect(screen.getByText('Add New Branch')).toBeDefined();
    // Submitting empty form surfaces required field errors without calling API.
    fireEvent.click(screen.getByTestId('admin-create-branch-submit-button'));
    expect(await screen.findByText('Branch name is required')).toBeDefined();
    expect(screen.getByText('City is required')).toBeDefined();
    expect(apiMod.createAdminSettingsBranchEnvelope).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Branch Name/i), { target: { value: 'South City Branch' } });
    fireEvent.change(screen.getByLabelText(/^City/i), { target: { value: 'Varanasi' } });
    fireEvent.change(screen.getByLabelText(/Branch Code/i), { target: { value: 'sth-02' } });
    fireEvent.click(screen.getByTestId('admin-create-branch-submit-button'));

    await waitFor(() => {
      expect(apiMod.createAdminSettingsBranchEnvelope).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'South City Branch', city: 'Varanasi', code: 'STH-02' }),
        expect.any(String),
      );
    });
    expect((await screen.findAllByText('South City Branch')).length).toBeGreaterThan(0);

    // After hitting 3/3 quota, button must disable and warning banner must show.
    await waitFor(() => {
      expect(screen.getByTestId('admin-branch-quota-badge').textContent).toContain('3 / 3');
      expect(screen.getByTestId('admin-add-branch-button')).toBeDisabled();
      expect(screen.getByTestId('admin-branch-quota-blocked-banner').textContent).toContain('Branch limit reached');
    });
    first.unmount();

    // Suspended subscription must also block creation even with remaining quota.
    mockQuota = {
      used: 1,
      limit: 3,
      remaining: 2,
      isUnlimited: false,
      isExceeded: false,
      subscriptionStatus: 'SUSPENDED',
      planName: 'Professional Tier',
    };
    renderWithQueryClient(<AdminSettingsBranchesPanel />);
    await waitFor(() => {
      expect(screen.getByTestId('admin-add-branch-button')).toBeDisabled();
      expect(screen.getByTestId('admin-branch-quota-blocked-banner').textContent).toContain('subscription is inactive or expired');
    });
  });
});
