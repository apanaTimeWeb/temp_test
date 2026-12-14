// @vitest-environment jsdom
import AdminSettingsProfileReadOnlyPanels from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileReadOnlyPanels';
import { ADMIN_PROFILE_NAVIGATION_ITEMS } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import messages from '@/app/frontend_admin/admin_settings/settings_profile/locales/admin_settings_profile_en.json';
import { fireEvent,render,screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe,expect,it,vi } from 'vitest';

const { toastMock } = vi.hoisted(() => {
  const toastMock = { info: vi.fn(), error: vi.fn(), success: vi.fn() };
  return { toastMock };
});
vi.mock('sonner', () => ({ default: toastMock, toast: toastMock, Toaster: () => null }));
vi.mock('@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileData', () => ({
  useAdminSettingsProfileRecord: () => ({
    saasSubscriptionStatus: 'ACTIVE',
    licenseKey: 'LIC-LIBOS-2026-X89',
  }),
  useAdminSettingsProfileMutations: () => ({ saveProfile: vi.fn() }),
}));

describe('AdminSettingsProfileReadOnlyPanels SuperAdmin SaaS Plan & Branch Entitlement', () => {
  it('renders SuperAdmin SaaS license details and quota progress bars under subscription view', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSettingsProfileReadOnlyPanels view="subscription" />
      </NextIntlClientProvider>
    );

    // Section title and SuperAdmin badge
    expect(screen.getByTestId('admin-superadmin-plan-section')).toBeTruthy();
    expect(screen.getByText('Library Subscription')).toBeTruthy();
    expect(screen.getByText(/SuperAdmin SaaS License/i)).toBeTruthy();
    expect(screen.getByText(/Smart Library Cloud Platform/i)).toBeTruthy();

    // Contract details
    expect(screen.getByText(/LIC-LIBOS-2026-X89/i)).toBeTruthy();
    expect(screen.getByText(/99.9% Uptime SLA/i)).toBeTruthy();

    // Upgrade action button triggers toast
    const upgradeBtn = screen.getByRole('button', { name: /Contact SuperAdmin to Upgrade/i });
    expect(upgradeBtn).toBeTruthy();
    fireEvent.click(upgradeBtn);
    expect(toastMock.success).toHaveBeenCalledWith(
      'Upgrade request sent to SuperAdmin! Our team will contact you shortly.',
      { id: 'admin-profile-upgrade-request' },
    );

    // Download invoice triggers toast
    const invoiceBtn = screen.getByRole('button', { name: /Download Invoice/i });
    expect(invoiceBtn).toBeTruthy();
    fireEvent.click(invoiceBtn);
    expect(toastMock.success).toHaveBeenCalledWith(
      'Downloading SuperAdmin SaaS Invoice #INV-2026-092...',
      { id: 'admin-profile-download-invoice' },
    );
  });

  it('keeps profile view clean and focused on personal profile overview', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSettingsProfileReadOnlyPanels view="profile" />
      </NextIntlClientProvider>
    );

    // Profile overview should render without the subscription plan section
    expect(screen.queryByTestId('admin-superadmin-plan-section')).toBeNull();
    expect(screen.getByText('Verified Administrator')).toBeTruthy();
  });

  it('places Platform Subscription directly below Profile Overview in navigation items', () => {
    expect(ADMIN_PROFILE_NAVIGATION_ITEMS[0].id).toBe('profile');
    expect(ADMIN_PROFILE_NAVIGATION_ITEMS[1].id).toBe('subscription');
    expect(ADMIN_PROFILE_NAVIGATION_ITEMS[1].label).toBe('Platform Subscription');
    expect(ADMIN_PROFILE_NAVIGATION_ITEMS[1].labelKey).toBe('NAV_SUBSCRIPTION');
  });
});
