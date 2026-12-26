// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_manager/manager_dashboard/dashboard_overview',
  useSearchParams: () => new URLSearchParams(),
}));

import { ManagerNavigationFeatureFallback } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationFeatureFallback';
import ManagerNavigationSidebar from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationSidebar';
import {
  MANAGER_FEATURE_ROUTE_MAPPINGS,
  mapManagerModuleIdsToHrefs,
  resolveManagerModuleIdForPath,
} from '@/app/frontend_manager/manager_navigation/navigation/constants/ManagerFeatureModuleMap';
import messages from '@/app/frontend_manager/manager_navigation/navigation/locales/manager_navigation_navigation_domain_en.json';

describe('Manager feature entitlement gating', () => {
  it('maps all 37 Manager submodules 1:1 with unique moduleIds and resolves /frontend_manager and /manager aliases', () => {
    expect(MANAGER_FEATURE_ROUTE_MAPPINGS).toHaveLength(37);
    expect(new Set(MANAGER_FEATURE_ROUTE_MAPPINGS.map((m) => m.moduleId)).size).toBe(37);
    expect(resolveManagerModuleIdForPath('/manager')).toBe('manager:dashboard-overview');
    expect(resolveManagerModuleIdForPath('/frontend_manager/manager_attendance/attendance_staff')).toBe('manager:attendance-staff');
    expect(resolveManagerModuleIdForPath('/frontend_manager/manager_accounts_assets/accounts_expenses')).toBe('manager:accounting-expenses');
    expect(resolveManagerModuleIdForPath('/manager/reports')).toBe('manager:dashboard-reports');
    expect(resolveManagerModuleIdForPath('/manager/manager_seats_shifts_lockers/lockers_management')).toBe('manager:lockers-management');
    expect(resolveManagerModuleIdForPath('/manager/unknown_route')).toBeNull();
  });

  it('hides Force_Disabled links and shows Upgrade lock badge on plan-locked links', () => {
    const hiddenHrefs = mapManagerModuleIdsToHrefs(['manager:accounting-expenses']);
    const lockedHrefs = mapManagerModuleIdsToHrefs(['manager:lockers-management']);
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerNavigationSidebar
          collapsed={false}
          mobileOpen={false}
          onToggle={vi.fn()}
          onMobileClose={vi.fn()}
          hiddenHrefs={hiddenHrefs}
          lockedHrefs={lockedHrefs}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.queryByTestId('manager-nav-link--frontend-manager-manager-accounts-assets-accounts-expenses')).toBeNull();

    const lockersLink = screen.getByTestId('manager-nav-link--frontend-manager-manager-seats-shifts-lockers-lockers-management');
    expect(lockersLink.getAttribute('data-locked')).toBe('true');
    expect(screen.getByTestId('manager-nav-locked-badge--frontend-manager-manager-seats-shifts-lockers-lockers-management').textContent).toContain('Upgrade');
  });

  it('renders LOCKED upgrade prompt and HIDDEN disabled state properly', () => {
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerNavigationFeatureFallback mode="LOCKED" planTier="Starter" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('manager_navigation-feature-locked')).toBeTruthy();
    expect(screen.getByTestId('manager_navigation-feature-request-upgrade')).toBeTruthy();
    expect(screen.getByText('Current plan: Starter')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerNavigationFeatureFallback mode="HIDDEN" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('manager_navigation-feature-hidden')).toBeTruthy();
    expect(screen.queryByTestId('manager_navigation-feature-request-upgrade')).toBeNull();

    rerender(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerNavigationFeatureFallback mode="LOCKED" planTier="Professional" reason="SUBSCRIPTION_SUSPENDED" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('Subscription suspended')).toBeTruthy();
    expect(screen.queryByTestId('manager_navigation-feature-back-dashboard')).toBeNull();
    expect(screen.getByTestId('manager_navigation-feature-request-upgrade')).toBeTruthy();
  });
});
