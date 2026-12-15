import { AdminSecurityBlockedUsersPanel } from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityBlockedUsersPanel';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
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
});
