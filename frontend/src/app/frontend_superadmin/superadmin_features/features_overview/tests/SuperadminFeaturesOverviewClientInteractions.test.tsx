// RESPONSIBILITY: Component interaction tests for SuperadminFeaturesOverviewPageClient.
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_features/features_overview/locales/superadmin_features_overview_en.json';

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      {ui}
    </NextIntlClientProvider>,
  );
}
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
    updatePlatformToggle: vi.fn().mockResolvedValue({ success: true, data: { moduleId: 'dashboard', field: 'platformDefault', value: false } }),
    saveTenantOverride: vi.fn().mockResolvedValue({ success: true, data: {} }),
    deleteTenantOverride: vi.fn().mockResolvedValue({ success: true, data: { id: 'ovr-1' } }),
    simulateApiGuard: vi.fn().mockResolvedValue({ success: true, data: {} }),
  }),
);

import SuperadminFeaturesOverviewPageClient from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewPageClient';
import {
  fetchPlatformModuleStates,
  fetchTenantOverrides,
  fetchFeatureTenants,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.api';
import {
  PlatformModuleStateResponseSchema,
  TenantModuleOverrideResponseSchema,
  FeatureTenantOptionSchema,
  ApiDenialSimulationResultSchema,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/schemas/superadmin_features_overview.schema';

describe('Superadmin Features Overview - Client Interactive Controls', () => {
  it('renders all 16 library module cards initially in grid view', () => {
    renderWithIntl(<SuperadminFeaturesOverviewPageClient />);

    expect(screen.getByText('07. Feature & Module Control')).toBeDefined();
    expect(screen.getByText('Total Library Modules')).toBeDefined();

    // Verify key modules are visible
    expect(screen.getByText('Dashboard')).toBeDefined();
    expect(screen.getByText('Locker Management')).toBeDefined();
    expect(screen.getByText('Members')).toBeDefined();
    expect(screen.getByText('Seat Management')).toBeDefined();
    expect(screen.getByText('Attendance & Biometrics')).toBeDefined();
    expect(screen.getByText('Finance')).toBeDefined();
    expect(screen.getByText('Accounts')).toBeDefined();
    expect(screen.getByText('Communication')).toBeDefined();
    expect(screen.getByText('Staff Management')).toBeDefined();
    expect(screen.getByText('Reports')).toBeDefined();
    expect(screen.getByText('Export & Import')).toBeDefined();
    expect(screen.getByText('Advanced Analytics')).toBeDefined();
    expect(screen.getByText('WhatsApp Integration')).toBeDefined();
    expect(screen.getByText('SMS Integration')).toBeDefined();
    expect(screen.getByText('Barcode/QR')).toBeDefined();
    expect(screen.getByText('API Access')).toBeDefined();
  });

  it('switches between Card Grid view and Matrix Table view', () => {
    renderWithIntl(<SuperadminFeaturesOverviewPageClient />);

    // Table view button with exact title "Matrix Table View"
    const tableBtn = screen.getByTitle('Matrix Table View');
    fireEvent.click(tableBtn);

    // Should show table headers
    expect(screen.getByRole('columnheader', { name: 'Category' })).toBeDefined();
    expect(screen.getByRole('columnheader', { name: 'SuperAdmin Control' })).toBeDefined();
    expect(screen.getByRole('columnheader', { name: 'Starter' })).toBeDefined();
    expect(screen.getByRole('columnheader', { name: 'Pro' })).toBeDefined();
    expect(screen.getByRole('columnheader', { name: 'Enterprise' })).toBeDefined();
    expect(screen.getByRole('columnheader', { name: 'Custom' })).toBeDefined();
  });

  it('filters modules using search bar and category tabs', () => {
    renderWithIntl(<SuperadminFeaturesOverviewPageClient />);

    const searchInput = screen.getByPlaceholderText('Search 16 modules, endpoints, or descriptions...');
    fireEvent.change(searchInput, { target: { value: 'WhatsApp' } });

    // Should match WhatsApp Integration
    expect(screen.getByText('WhatsApp Integration')).toBeDefined();

    // Reset search
    fireEvent.change(searchInput, { target: { value: '' } });

    // Filter by Finance category
    const financeTab = screen.getByText('Finance & Accounts');
    fireEvent.click(financeTab);

    expect(screen.getByText('Finance')).toBeDefined();
    expect(screen.getByText('Accounts')).toBeDefined();
  });

  it('switches governance scope to a specific library and shows bulk actions', async () => {
    renderWithIntl(<SuperadminFeaturesOverviewPageClient />);

    fireEvent.click(screen.getByText(/Platform-Wide Defaults/i));
    await waitFor(() => {
      expect(screen.getByText(/Patna Central Reading Rooms/i)).toBeDefined();
    });
    fireEvent.click(screen.getByText(/Patna Central Reading Rooms/i));

    // Bulk action buttons should now be available
    expect(screen.getByText('Enable All')).toBeDefined();
    expect(screen.getByText('Disable All')).toBeDefined();
    expect(screen.getByText('Reset Plan')).toBeDefined();
  });

  it('opens and closes Custom Exception Override Modal from module card', () => {
    renderWithIntl(<SuperadminFeaturesOverviewPageClient />);

    const overrideButtons = screen.getAllByText('Manage Custom Override');
    fireEvent.click(overrideButtons[0]);

    // Modal title should appear
    expect(screen.getByText('Custom Exception Override')).toBeDefined();

    // Close button
    const closeBtn = screen.getByText('Cancel');
    fireEvent.click(closeBtn);

    expect(screen.queryByText('Custom Exception Override')).toBeNull();
  });

  it('locks core Dashboard bundle and toggles non-core platform default switch in grid view', () => {
    renderWithIntl(<SuperadminFeaturesOverviewPageClient />);

    const dashboardToggle = screen.getByLabelText('Platform default toggle for Dashboard') as HTMLButtonElement;
    expect(dashboardToggle).toBeDefined();
    expect(dashboardToggle.disabled).toBe(true);
    expect(dashboardToggle.getAttribute('aria-checked')).toBe('true');

    const lockersToggle = screen.getByLabelText('Platform default toggle for Locker Management') as HTMLButtonElement;
    expect(lockersToggle.disabled).toBe(false);
    const initial = lockersToggle.getAttribute('aria-checked');
    fireEvent.click(lockersToggle);
    expect(lockersToggle.getAttribute('aria-checked')).toBe(initial === 'true' ? 'false' : 'true');
    fireEvent.click(lockersToggle);
    expect(lockersToggle.getAttribute('aria-checked')).toBe(initial);
  });

  it('toggles library module switch when scope is set to a library', async () => {
    renderWithIntl(<SuperadminFeaturesOverviewPageClient />);

    fireEvent.click(screen.getByText(/Platform-Wide Defaults/i));
    await waitFor(() => {
      expect(screen.getByText(/Patna Central Reading Rooms/i)).toBeDefined();
    });
    fireEvent.click(screen.getByText(/Patna Central Reading Rooms/i));

    const lockersToggle = screen.getByLabelText('Toggle Locker Management for current library');
    expect(lockersToggle).toBeDefined();
    const initialChecked = lockersToggle.getAttribute('aria-checked');

    // Click toggle
    fireEvent.click(lockersToggle);
    expect(lockersToggle.getAttribute('aria-checked')).toBe(initialChecked === 'true' ? 'false' : 'true');
  });

  it('invokes live reload endpoints when clicking Refresh button', async () => {
    renderWithIntl(<SuperadminFeaturesOverviewPageClient />);

    const initialPlatformCalls = vi.mocked(fetchPlatformModuleStates).mock.calls.length;
    const initialOverridesCalls = vi.mocked(fetchTenantOverrides).mock.calls.length;
    const initialTenantsCalls = vi.mocked(fetchFeatureTenants).mock.calls.length;

    const refreshButton = screen.getByRole('button', { name: /refresh/i });
    fireEvent.click(refreshButton);

    await waitFor(() => {
      expect(vi.mocked(fetchPlatformModuleStates).mock.calls.length).toBeGreaterThan(initialPlatformCalls);
      expect(vi.mocked(fetchTenantOverrides).mock.calls.length).toBeGreaterThan(initialOverridesCalls);
      expect(vi.mocked(fetchFeatureTenants).mock.calls.length).toBeGreaterThan(initialTenantsCalls);
    });
  });

  it('validates API response boundary schemas via Zod', () => {
    expect(PlatformModuleStateResponseSchema.array().safeParse(INITIAL_PLATFORM_MODULE_STATES).success).toBe(true);
    expect(TenantModuleOverrideResponseSchema.array().safeParse(INITIAL_TENANT_OVERRIDES).success).toBe(true);
    expect(FeatureTenantOptionSchema.array().safeParse(MOCK_TENANTS_LIST).success).toBe(true);
    expect(
      ApiDenialSimulationResultSchema.safeParse({
        endpoint: '/api/v1/library/lockers/allocations',
        method: 'POST',
        allowed: false,
        httpStatus: 403,
        evaluatedHierarchy: {
          platformDefault: true,
          planEntitled: true,
          tenantOverride: 'Force_Disabled',
        },
        reason: 'Disabled by tenant override',
      }).success,
    ).toBe(true);
  });
});
