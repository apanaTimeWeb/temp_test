import { ADMIN_NAVIGATION_GROUPS } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_navigation_constants';
import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import AdminSecurityDeviceSessionsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityDeviceSessionsPanel';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api', () => ({
  fetchAdminSecuritySessions: vi.fn(async () => ({ success: true, data: [] })),
  revokeAdminSecuritySession: vi.fn(async () => ({ success: true, data: { id: 's1' } })),
  revokeOtherAdminSecuritySessions: vi.fn(async () => ({ success: true, data: { revokedCount: 0 } })),
}));

describe('Admin Settings Security Sessions & Navigation Controls', () => {
  it('includes Settings Security in sidebar navigation submodules under settings group', () => {
    const settingsGroup = ADMIN_NAVIGATION_GROUPS.find((g) => g.id === 'settings');
    expect(settingsGroup).toBeDefined();
    const securitySub = settingsGroup?.submodules.find(
      (sub) => sub.href === ADMIN_ROUTES.SETTINGS_SECURITY,
    );
    expect(securitySub).toBeDefined();
    expect(securitySub?.labelKey).toBe('SUBMODULE_SETTINGS_SECURITY');
    expect(securitySub?.href).toBe('/admin/admin_settings/settings_security');
  });

  it('renders device sessions empty state when no live device sessions exist', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminSecurityDeviceSessionsPanel />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('No active device sessions')).toBeDefined();
    });
    expect(screen.queryAllByRole('button', { name: 'REVOKE' })).toHaveLength(0);
  });
});
