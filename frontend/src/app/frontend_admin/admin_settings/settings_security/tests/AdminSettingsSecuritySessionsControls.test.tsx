import { ADMIN_NAVIGATION_GROUPS } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/config/admin_navigation_sidebar_navigation_constants';
import AdminSecurityDeviceSessionsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityDeviceSessionsPanel';
import { ADMIN_ROUTES } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_constants/AdminApplicationRoutes';
import { render, screen } from '@testing-library/react';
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

  it('renders device sessions empty state when no live device sessions exist', () => {
    render(<AdminSecurityDeviceSessionsPanel />);

    expect(screen.getByText('No active device sessions')).toBeDefined();
    expect(screen.queryAllByRole('button', { name: 'REVOKE' })).toHaveLength(0);
  });
});
