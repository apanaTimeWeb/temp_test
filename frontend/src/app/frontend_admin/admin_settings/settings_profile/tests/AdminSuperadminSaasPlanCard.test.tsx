// @vitest-environment jsdom
import AdminSettingsProfileReadOnlyPanels from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileReadOnlyPanels';
import { ADMIN_SETTINGS_PROFILE_ROUTES } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import { ADMIN_PROFILE_NAVIGATION_ITEMS } from '@/app/frontend_admin/admin_settings/settings_profile/constants/admin_settings_profile.constants';
import messages from '@/app/frontend_admin/admin_settings/settings_profile/locales/admin_settings_profile_en.json';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

const { toastMock } = vi.hoisted(() => {
  const toastMock = { info: vi.fn(), error: vi.fn(), success: vi.fn() };
  return { toastMock };
});
vi.mock('sonner', () => ({ default: toastMock, toast: toastMock, Toaster: () => null }));
vi.mock('@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileData', () => ({
  useAdminSettingsProfileRecord: () => ({
    saasSubscriptionStatus: 'ACTIVE',
    licenseKey: 'LIC-LIBOS-2026-X89',
    currencyCode: 'INR',
  }),
  useAdminSettingsProfileSubscription: () => ({
    subscription: {
      planName: 'Enterprise Multi-Branch',
      provider: 'Smart Library Cloud Platform',
      billingCycle: 'YEARLY',
      status: 'ACTIVE',
      currency: 'INR',
      recurringAmountMinor: '2400000',
      startsAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2027-01-01T00:00:00.000Z',
      daysRemaining: 17,
      autoRenewal: true,
      licenseKey: 'LIC-LIBOS-2026-X89',
      supportLevel: 'PRIORITY',
      features: ['Seat & Shift Matrix', 'Reports & CSV Export'],
      quotas: {
        branches: { used: 2, total: 5 },
        seats: { used: 120, total: 250 },
        messages: { used: 450, total: 2000 },
        staff: { used: 4, total: 10 },
      },
    },
    isLoading: false,
    isError: false,
    error: null,
    reload: vi.fn(),
  }),
  useAdminSettingsProfileSessions: () => ({
    sessions: [],
    isLoading: false,
    isError: false,
    error: null,
    reload: vi.fn(),
    isRevoking: false,
    revokeSession: vi.fn(),
  }),
  useAdminSettingsProfileHistory: () => ({
    history: [],
    isLoading: false,
    isError: false,
    error: null,
    reload: vi.fn(),
  }),
}));

describe('AdminSettingsProfileReadOnlyPanels SuperAdmin SaaS Plan & Branch Entitlement', () => {
  it('renders live SuperAdmin SaaS license details, computed quotas, and upgrade link under subscription view', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSettingsProfileReadOnlyPanels view="subscription" />
      </NextIntlClientProvider>,
    );

    expect(screen.getByTestId('admin-superadmin-plan-section')).toBeTruthy();
    expect(screen.getByText('Enterprise Multi-Branch')).toBeTruthy();
    expect(screen.getByText(/LIC-LIBOS-2026-X89/i)).toBeTruthy();
    expect(screen.getByText(/PRIORITY Support/i)).toBeTruthy();
    expect(screen.getByText('2/5')).toBeTruthy();
    expect(screen.getByText('120/250')).toBeTruthy();

    const upgradeLink = screen.getByRole('link', { name: /Contact SuperAdmin to Upgrade/i });
    expect(upgradeLink.getAttribute('href')).toBe(ADMIN_SETTINGS_PROFILE_ROUTES.SUBSCRIPTION_SUPPORT);

    const statementBtn = screen.getByRole('button', { name: /Download Statement/i });
    fireEvent.click(statementBtn);
    expect(toastMock.success).toHaveBeenCalledWith('Subscription statement downloaded.', {
      id: 'admin-profile-download-invoice',
    });
  });

  it('keeps profile view clean and focused on personal profile overview', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSettingsProfileReadOnlyPanels view="profile" />
      </NextIntlClientProvider>,
    );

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
