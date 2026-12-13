import AdminSecurityDeviceSessionsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityDeviceSessionsPanel';
import AdminSecurityFailedLoginsPanel from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityFailedLoginsPanel';
import { render,screen } from '@testing-library/react';
import { describe,expect,it,vi } from 'vitest';
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
describe('security responsive panels', () => {
  it('renders failed-login and device-session tables without hardcoded demo rows', () => {
    const { rerender } = render(<AdminSecurityFailedLoginsPanel />);
    expect(screen.getAllByRole('table').length).toBe(1);
    expect(screen.getAllByText('COLUMN_IP').length).toBeGreaterThan(0);
    rerender(<AdminSecurityDeviceSessionsPanel />);
    expect(screen.getByText('No active device sessions')).toBeDefined();
  });
});
