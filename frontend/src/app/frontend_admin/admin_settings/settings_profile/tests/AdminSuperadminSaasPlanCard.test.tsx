// @vitest-environment jsdom
import AdminSettingsProfileReadOnlyPanels from '@/app/frontend_admin/admin_settings/settings_profile/components/AdminSettingsProfileReadOnlyPanels';
import { ADMIN_SETTINGS_PROFILE_ROUTES } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import { ADMIN_PROFILE_NAVIGATION_ITEMS } from '@/app/frontend_admin/admin_settings/settings_profile/constants/admin_settings_profile.constants';
import messages from '@/app/frontend_admin/admin_settings/settings_profile/locales/admin_settings_profile_en.json';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

const { toastMock, subMock } = vi.hoisted(() => {
  const toastMock = { info: vi.fn(), error: vi.fn(), success: vi.fn() };
  const subMock = {
    value: {
      planName: 'Enterprise Multi-Branch',
      provider: 'Smart Library Cloud Platform',
      billingCycle: 'YEARLY',
      status: 'ACTIVE',
      subscriptionExpired: false,
      hasSubscription: true,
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
        branches: { used: 2, total: 5, limit: 5, isUnlimited: false, isExceeded: false, overBy: 0 },
        members: { used: 120, total: 250, limit: 250, isUnlimited: false, isExceeded: false, overBy: 0 },
        seats: { used: 300, total: 0, limit: null, isUnlimited: true, isExceeded: false, overBy: 0 },
        lockers: { used: 18, total: 10, limit: 10, isUnlimited: false, isExceeded: true, overBy: 8 },
        messages: { used: 450, total: 2000, limit: 2000, isUnlimited: false, isExceeded: false, overBy: 0 },
        staff: { used: 4, total: 3, limit: 3, isUnlimited: false, isExceeded: true, overBy: 1 },
        admins: { used: 2, total: 3, limit: 3, isUnlimited: false, isExceeded: false, overBy: 0 },
        storageBytes: { used: null, total: 1073741824, limit: 1073741824, isUnlimited: false, isExceeded: false, overBy: 0, isTracked: false },
      },
    },
  };
  return { toastMock, subMock };
});
vi.mock('sonner', () => ({ default: toastMock, toast: toastMock, Toaster: () => null }));
vi.mock('@/app/frontend_admin/admin_settings/settings_profile/hooks/useAdminSettingsProfileData', () => ({
  useAdminSettingsProfileQuery: () => ({
    profile: {
      saasSubscriptionStatus: 'ACTIVE',
      licenseKey: 'LIC-LIBOS-2026-X89',
      currencyCode: 'INR',
    },
    isLoading: false,
    isError: false,
    error: null,
    reload: vi.fn(),
  }),
  useAdminSettingsProfileRecord: () => ({
    saasSubscriptionStatus: 'ACTIVE',
    licenseKey: 'LIC-LIBOS-2026-X89',
    currencyCode: 'INR',
  }),
  useAdminSettingsProfileSubscription: () => ({
    subscription: subMock.value,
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
  it('renders live SuperAdmin SaaS license details, computed quotas, and upgrade link under subscription view', async () => {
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
    expect(screen.getByText('4/3')).toBeTruthy();
    expect(screen.getByText('Over limit by 1')).toBeTruthy();
    expect(screen.getByText('18/10')).toBeTruthy();
    expect(screen.getByText('Over limit by 8')).toBeTruthy();
    expect(screen.getByText(/300 \/ Unlimited/i)).toBeTruthy();
    expect(screen.getByText('2/3')).toBeTruthy();
    expect(screen.getByText('Not tracked / 1 GB')).toBeTruthy();

    const upgradeLink = screen.getByRole('link', { name: /Contact SuperAdmin to Upgrade/i });
    expect(upgradeLink.getAttribute('href')).toBe(ADMIN_SETTINGS_PROFILE_ROUTES.SUBSCRIPTION_SUPPORT);

    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    let capturedBlob: Blob | null = null;
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      capturedBlob = blob instanceof Blob ? blob : null;
      return 'blob:test-statement';
    });
    URL.revokeObjectURL = vi.fn();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      const statementBtn = screen.getByRole('button', { name: /Download Statement/i });
      fireEvent.click(statementBtn);
      expect(toastMock.success).toHaveBeenCalledWith('Subscription statement downloaded.', {
        id: 'admin-profile-download-invoice',
      });
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(capturedBlob).not.toBeNull();
      const csvText = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(reader.error ?? new Error('Failed to read CSV blob'));
        reader.readAsText(capturedBlob as unknown as Blob);
      });
      expect(csvText).toContain('Members Used,"120/250"');
      expect(csvText).toContain('Physical Seats,"300/Unlimited"');
      expect(csvText).toContain('Physical Lockers,"18/10 (Over limit by 8)"');
      expect(csvText).toContain('Staff Accounts,"4/3 (Over limit by 1)"');
      expect(csvText).not.toContain('300/0');
    } finally {
      clickSpy.mockRestore();
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });

  it('keeps profile view clean and focused on personal profile overview', () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSettingsProfileReadOnlyPanels view="profile" />
      </NextIntlClientProvider>,
    );

    expect(screen.queryByTestId('admin-superadmin-plan-section')).toBeNull();
    expect(screen.queryByText('Verified Administrator')).toBeNull();
    expect(screen.getByText('ACTIVE')).toBeTruthy();
    expect(screen.getByText('Admin')).toBeTruthy();
  });

  it('places Platform Subscription directly below Profile Overview in navigation items', () => {
    expect(ADMIN_PROFILE_NAVIGATION_ITEMS[0].id).toBe('profile');
    expect(ADMIN_PROFILE_NAVIGATION_ITEMS[1].id).toBe('subscription');
    expect(ADMIN_PROFILE_NAVIGATION_ITEMS[1].label).toBe('Platform Subscription');
    expect(ADMIN_PROFILE_NAVIGATION_ITEMS[1].labelKey).toBe('NAV_SUBSCRIPTION');
  });
});
