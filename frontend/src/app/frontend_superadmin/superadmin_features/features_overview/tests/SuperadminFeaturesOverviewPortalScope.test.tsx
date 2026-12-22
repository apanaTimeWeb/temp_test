// @vitest-environment jsdom
// RESPONSIBILITY: Behavioral tests for 3-tab portal scope switching (16 Bundles | 34 Admin | 36 Manager), CORE lock protection, and isolated overrides.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import enMessages from '@/app/frontend_superadmin/superadmin_features/features_overview/locales/superadmin_features_overview_en.json';
import {
  INITIAL_PLATFORM_MODULE_STATES,
  INITIAL_TENANT_OVERRIDES,
  MOCK_TENANTS_LIST,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/mocks/fixtures/superadmin_features_overview.fixtures';

vi.mock(
  '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api',
  () => ({
    fetchPlatformModuleStates: vi.fn().mockResolvedValue({ success: true, data: INITIAL_PLATFORM_MODULE_STATES }),
    fetchTenantOverrides: vi.fn().mockResolvedValue({ success: true, data: INITIAL_TENANT_OVERRIDES }),
    fetchFeatureTenants: vi.fn().mockResolvedValue({ success: true, data: MOCK_TENANTS_LIST }),
    updatePlatformToggle: vi.fn().mockResolvedValue({ success: true, data: { moduleId: 'admin:lockers-matrix', field: 'platformDefault', value: false } }),
    saveTenantOverride: vi.fn().mockImplementation(async (ovr) => ({
      success: true,
      data: { ...ovr, id: 'ovr-saved-1', updatedAt: '2026-12-22T00:00:00.000Z', updatedBy: 'superadmin' },
    })),
    deleteTenantOverride: vi.fn().mockResolvedValue({ success: true, data: { id: 'ovr-1' } }),
    simulateApiGuard: vi.fn().mockResolvedValue({ success: true, data: {} }),
  }),
);

import { saveTenantOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import SuperadminFeaturesOverviewPageClient from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewPageClient';
import {
  ADMIN_PORTAL_MODULES,
  MANAGER_PORTAL_MODULES,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview_portal_catalog';
import { computeEffectiveAccess } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils';

function renderClient() {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <SuperadminFeaturesOverviewPageClient />
    </NextIntlClientProvider>,
  );
}

describe('Superadmin Features Overview - Portal Scope Tabs & CORE Lock', () => {
  it('mirrors exact canonical counts (34 Admin + 36 Manager) with unique IDs', () => {
    expect(ADMIN_PORTAL_MODULES).toHaveLength(34);
    expect(MANAGER_PORTAL_MODULES).toHaveLength(36);
    expect(new Set([...ADMIN_PORTAL_MODULES, ...MANAGER_PORTAL_MODULES].map((m) => m.id)).size).toBe(70);
  });

  it('switches to Admin and Manager tabs, disables toggles on CORE modules, and isolates overrides', async () => {
    renderClient();

    expect(screen.getByTestId('superadmin_features-portal-tab-both').textContent).toContain('16');
    expect(screen.getByTestId('superadmin_features-portal-tab-admin').textContent).toContain('34');
    expect(screen.getByTestId('superadmin_features-portal-tab-manager').textContent).toContain('36');

    fireEvent.click(screen.getByTestId('superadmin_features-portal-tab-admin'));
    expect(screen.getByTestId('superadmin_features-core-badge-admin:dashboard-overview')).toBeTruthy();
    expect(screen.getByPlaceholderText('Search 34 modules, endpoints, or descriptions...')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'All Modules (34)' })).toBeTruthy();
    expect(screen.queryByText('-70')).toBeNull();
    const adminCoreToggle = screen.getByLabelText('Platform default toggle for Dashboard Overview') as HTMLButtonElement;
    expect(adminCoreToggle.disabled).toBe(true);

    fireEvent.click(screen.getByTestId('superadmin_features-portal-tab-manager'));
    expect(screen.getByTestId('superadmin_features-core-badge-manager:finance-collect-fee')).toBeTruthy();
    expect(screen.getByPlaceholderText('Search 36 modules, endpoints, or descriptions...')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'All Modules (36)' })).toBeTruthy();
    expect(screen.getByText('QR Scanner')).toBeTruthy();

    const expensesCard = screen.getByText('Expenses').closest('div.p-5') as HTMLElement;
    expect(expensesCard).toBeTruthy();
    fireEvent.click(within(expensesCard).getByRole('button', { name: /Manage Custom Override/i }));

    const scopeSelect = screen.getByTestId('superadmin_features-override-portal-scope') as HTMLSelectElement;
    expect(scopeSelect.value).toBe('MANAGER');
    expect(scopeSelect.disabled).toBe(true);

    // Select a library organization deterministically regardless of async tenant fetch timing
    const dialog = screen.getByRole('dialog');
    const tenantPlaceholder = within(dialog).queryByText(/Select Library Organization/i);
    if (tenantPlaceholder) {
      fireEvent.click(tenantPlaceholder);
      const listbox = await screen.findByRole('listbox');
      fireEvent.click(await within(listbox).findByText(/Patna Central Reading Rooms/i));
    }
    fireEvent.change(screen.getByPlaceholderText(/Granted 30-day trial/i), {
      target: { value: 'Disable expenses for branch manager' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Custom Override/i }));

    await waitFor(() => {
      expect(vi.mocked(saveTenantOverride)).toHaveBeenCalledWith(
        expect.objectContaining({
          tenantId: 'tenant_patna',
          tenantName: 'Patna Central Reading Rooms',
          portalScope: 'MANAGER',
          moduleId: 'manager:accounting-expenses',
        }),
        expect.any(String),
      );
    });
  });

  it('keeps Admin and Manager effective access strictly isolated for portal-scoped overrides', () => {
    const adminAccess = computeEffectiveAccess({
      moduleId: 'admin:accounting-expenses',
      platformStates: [],
      tenantPlanTier: 'Professional',
      tenantId: 'lib-1',
      overrides: [
        {
          id: 'ov-mgr',
          tenantId: 'lib-1',
          tenantName: 'Sharma Library',
          portalScope: 'MANAGER',
          moduleId: 'manager:accounting-expenses',
          moduleName: 'Expenses',
          overrideStatus: 'Force_Disabled',
          reason: 'Hide from manager only',
          updatedAt: '2026-12-22T00:00:00.000Z',
          updatedBy: 'superadmin',
        },
      ],
    });
    const managerAccess = computeEffectiveAccess({
      moduleId: 'manager:accounting-expenses',
      platformStates: [],
      tenantPlanTier: 'Professional',
      tenantId: 'lib-1',
      overrides: [
        {
          id: 'ov-mgr',
          tenantId: 'lib-1',
          tenantName: 'Sharma Library',
          portalScope: 'MANAGER',
          moduleId: 'manager:accounting-expenses',
          moduleName: 'Expenses',
          overrideStatus: 'Force_Disabled',
          reason: 'Hide from manager only',
          updatedAt: '2026-12-22T00:00:00.000Z',
          updatedBy: 'superadmin',
        },
      ],
    });
    expect(adminAccess.effectiveAllowed).toBe(true);
    expect(managerAccess.effectiveAllowed).toBe(false);
  });
});
