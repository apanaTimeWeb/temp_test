import AdminSettingsProfileMain from '@/app/frontend_admin/admin_settings/settings_profile/page';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
}));
vi.mock('@/lib/runtimeFeatures', () => ({ isFrontendDemoModeEnabled: () => false }));

describe('AdminSettingsProfileMain in live non-demo mode', () => {
  afterEach(() => vi.restoreAllMocks());

  it('does not leak demo profile fixtures in non-demo mode', () => {
    render(<AdminSettingsProfileMain />);
    expect(screen.getByText('Library Admin')).toBeTruthy();
    expect(screen.queryByText('admin@smartlibrary.example')).toBeNull();
  });

  it('switches to the sessions tab when navigation-sessions is clicked', () => {
    render(<AdminSettingsProfileMain />);
    fireEvent.click(screen.getByTestId('admin_profile-AdminProfilePage-navigation-sessions'));
    expect(screen.getByText('ADMIN_PROFILE.SESSIONS_TITLE')).toBeTruthy();
  });
});
