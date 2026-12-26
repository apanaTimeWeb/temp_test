import { AdminSecurityBlockedUsersPanel } from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityBlockedUsersPanel';
import {
  fetchAdminSecurityManagedUsers,
  updateAdminSecurityUserStatus,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/admin/admin_settings/settings_security',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api', () => ({
  fetchAdminSecurityManagedUsers: vi.fn(async () => ({ success: true, data: [] })),
  updateAdminSecurityUserStatus: vi.fn(async () => ({ success: true, data: null })),
}));

describe('AdminSecurityBlockedUsersPanel', () => {
  it('renders blocked-users section without hardcoded demo accounts', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminSecurityBlockedUsersPanel />
      </QueryClientProvider>,
    );
    expect(screen.getByRole('heading', { name: 'BLOCKED_USERS_TITLE' })).toBeDefined();
    expect(screen.queryAllByRole('button', { name: 'UNLOCK_ACCOUNT' })).toHaveLength(0);
    expect(screen.queryAllByRole('button', { name: 'LOCK_ACCOUNT' })).toHaveLength(0);
  });

  it('persists account lock mutation with reason when confirmed', async () => {
    const mockedFetch = vi.mocked(fetchAdminSecurityManagedUsers);
    const mockedUpdate = vi.mocked(updateAdminSecurityUserStatus);
    mockedFetch.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: [
        {
          id: 'u-1',
          displayName: 'Meera Nair',
          email: 'meera@library.local',
          role: 'Branch Manager',
          status: 'ACTIVE',
          lockedAt: null,
          lockReason: null,
        },
      ],
    });
    mockedUpdate.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: {
        id: 'u-1',
        displayName: 'Meera Nair',
        email: 'meera@library.local',
        role: 'Branch Manager',
        status: 'LOCKED',
        lockedAt: '2026-12-15T10:00:00.000Z',
        lockReason: 'Shift audit',
      },
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminSecurityBlockedUsersPanel />
      </QueryClientProvider>,
    );

    const lockBtn = await waitFor(() => screen.getByTestId('admin_security-AdminSettingsSecurityMain-control-lock-u-1'));
    fireEvent.click(lockBtn);
    fireEvent.change(screen.getByLabelText('BLOCKED_REASON_LABEL'), { target: { value: 'Shift audit' } });
    fireEvent.click(screen.getByTestId('admin_security-confirm-user-status-btn'));

    await waitFor(() => {
      expect(mockedUpdate).toHaveBeenCalledWith(
        'u-1',
        { status: 'LOCKED', reason: 'Shift audit' },
        expect.any(String),
      );
    });
  });
});
