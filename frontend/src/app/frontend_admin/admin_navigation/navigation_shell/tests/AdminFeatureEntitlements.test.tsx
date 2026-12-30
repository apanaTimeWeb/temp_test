// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin/admin_dashboard/dashboard_overview',
}));

import { AdminNavigationSidebar } from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/components/AdminNavigationSidebar';
import sidebarEn from '@/app/frontend_admin/admin_navigation/admin_navigation_sidebar/locales/admin_navigation_sidebar_en.json';
import { AdminFeatureAccessFallback } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminFeatureAccessFallback';
import {
  ADMIN_FEATURE_ROUTE_MAPPINGS,
  mapAdminModuleIdsToHrefs,
  resolveAdminModuleIdForPath,
} from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminFeatureModuleMap';
import shellEn from '@/app/frontend_admin/admin_navigation/navigation_shell/locales/admin_shell_en.json';
import { AdminPortalEntitlementsPayloadSchema } from '@/app/frontend_admin/admin_navigation/navigation_shell/schemas/admin_navigation_shell_entitlements.schema';

describe('Admin feature entitlement gating', () => {
  it('maps all 35 Admin submodules with 34 unique moduleIds (assets_maintenance intentionally reuses admin:assets-register) and resolves /admin and /frontend_admin paths', () => {
    expect(ADMIN_FEATURE_ROUTE_MAPPINGS).toHaveLength(35);
    expect(new Set(ADMIN_FEATURE_ROUTE_MAPPINGS.map((m) => m.moduleId)).size).toBe(34);
    expect(resolveAdminModuleIdForPath('/admin/admin_lockers/lockers_matrix')).toBe('admin:lockers-matrix');
    expect(resolveAdminModuleIdForPath('/frontend_admin/admin_accounting/accounts_expenses?tab=all')).toBe('admin:accounting-expenses');
    expect(resolveAdminModuleIdForPath('/admin/unknown_route')).toBeNull();
  });

  it('hides Force_Disabled links (and empties group) and shows Upgrade lock badge on plan-locked links', () => {
    const hiddenHrefs = mapAdminModuleIdsToHrefs(['admin:lockers-matrix']);
    const lockedHrefs = mapAdminModuleIdsToHrefs(['admin:accounting-expenses']);
    render(
      <NextIntlClientProvider locale="en" messages={sidebarEn}>
        <AdminNavigationSidebar hiddenHrefs={hiddenHrefs} lockedHrefs={lockedHrefs} />
      </NextIntlClientProvider>,
    );
    expect(screen.queryByTestId('admin_sidebar-AdminNavigationSidebar-link-admin-admin-lockers-lockers-matrix')).toBeNull();
    expect(screen.queryByTestId('admin_sidebar-AdminNavigationSidebar-group-lockers')).toBeNull();

    const expensesLink = screen.getByTestId('admin_sidebar-AdminNavigationSidebar-link-admin-admin-accounting-accounts-expenses');
    expect(expensesLink.getAttribute('data-locked')).toBe('true');
    expect(screen.getByTestId('admin_sidebar-locked-badge-admin-admin-accounting-accounts-expenses').textContent).toContain('Upgrade');
  });

  it('renders LOCKED upgrade prompt and HIDDEN disabled state properly', () => {
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={shellEn}>
        <AdminFeatureAccessFallback mode="LOCKED" planTier="Starter" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('admin_navigation-feature-locked')).toBeTruthy();
    expect(screen.getByTestId('admin_navigation-feature-request-upgrade')).toBeTruthy();
    expect(screen.getByText('Current plan: Starter')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={shellEn}>
        <AdminFeatureAccessFallback mode="HIDDEN" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('admin_navigation-feature-hidden')).toBeTruthy();
    expect(screen.queryByTestId('admin_navigation-feature-request-upgrade')).toBeNull();

    rerender(
      <NextIntlClientProvider locale="en" messages={shellEn}>
        <AdminFeatureAccessFallback mode="LOCKED" planTier="Professional" reason="SUBSCRIPTION_SUSPENDED" />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('Subscription suspended')).toBeTruthy();
    const renewLink = screen.getByTestId('admin_navigation-feature-back-dashboard');
    expect(renewLink.getAttribute('href')).toBe('/admin/admin_settings/settings_profile?view=subscription');
    expect(screen.getByText('View Plan & Renew')).toBeTruthy();
  });

  it('accepts Custom SaaS planTier in AdminPortalEntitlementsPayloadSchema', () => {
    const parsed = AdminPortalEntitlementsPayloadSchema.safeParse({
      portal: 'ADMIN',
      planTier: 'Custom',
      enabledKeys: ['dashboard'],
      lockedKeys: [],
      hiddenKeys: [],
      decisions: {},
      resolvedAt: '2026-12-30T12:00:00.000Z',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.planTier).toBe('Custom');
  });
});
