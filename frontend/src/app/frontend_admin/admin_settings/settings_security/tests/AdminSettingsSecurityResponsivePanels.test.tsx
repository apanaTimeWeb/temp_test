import AdminSecurityDeviceSessionsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityDeviceSessionsPanel';
import AdminSecurityFailedLoginsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityFailedLoginsPanel';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/admin/admin_settings/settings_security',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api', () => ({
  fetchAdminSecurityFailedLogins: vi.fn(async () => ({ success: true, data: [] })),
  fetchAdminSecuritySessions: vi.fn(async () => ({ success: true, data: [] })),
  revokeAdminSecuritySession: vi.fn(async () => ({ success: true, data: { id: 's1' } })),
  revokeOtherAdminSecuritySessions: vi.fn(async () => ({ success: true, data: { revokedCount: 0 } })),
}));

describe('security responsive panels', () => {
  it('renders failed-login and device-session tables without hardcoded demo rows', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <AdminSecurityFailedLoginsPanel />
      </QueryClientProvider>,
    );
    await waitFor(() => {
      expect(screen.getAllByRole('table').length).toBe(1);
    });
    expect(screen.getAllByText('COLUMN_IP').length).toBeGreaterThan(0);

    rerender(
      <QueryClientProvider client={client}>
        <AdminSecurityDeviceSessionsPanel />
      </QueryClientProvider>,
    );
    await waitFor(() => {
      expect(screen.getByText('DEVICE_EMPTY_TITLE')).toBeDefined();
    });
  });
});
