import { AdminSecurityBlockedUsersPanel } from '@/app/frontend_admin/admin_settings/settings_security/components/AdminSettingsSecurityPage';
import { render,screen } from '@testing-library/react';
import { describe,expect,it,vi } from 'vitest';
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
describe('AdminSecurityBlockedUsersPanel', () => {
  it('renders blocked-users section without hardcoded demo accounts', () => {
    render(<AdminSecurityBlockedUsersPanel />);
    expect(screen.getByRole('heading', { name: 'BLOCKED_USERS_TITLE' })).toBeDefined();
    expect(screen.queryAllByRole('button', { name: 'UNLOCK_ACCOUNT' })).toHaveLength(0);
    expect(screen.queryAllByRole('button', { name: 'LOCK_ACCOUNT' })).toHaveLength(0);
  });
});
