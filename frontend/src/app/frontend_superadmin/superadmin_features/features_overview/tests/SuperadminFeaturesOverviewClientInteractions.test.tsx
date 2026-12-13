// RESPONSIBILITY: Component interaction tests for SuperadminFeaturesOverviewPageClient.
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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

describe('Superadmin Features Overview - Client Interactive Controls', () => {
  it('renders all 16 library module cards initially in grid view', () => {
    render(<SuperadminFeaturesOverviewPageClient />);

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
    render(<SuperadminFeaturesOverviewPageClient />);

    // Table view button with exact title "Matrix Table View"
    const tableBtn = screen.getByTitle('Matrix Table View');
    fireEvent.click(tableBtn);

    // Should show table headers
    expect(screen.getByText('Category')).toBeDefined();
    expect(screen.getByText('SuperAdmin Control')).toBeDefined();
    expect(screen.getByText('Starter')).toBeDefined();
    expect(screen.getByText('Pro')).toBeDefined();
    expect(screen.getByText('Enterprise')).toBeDefined();
  });

  it('filters modules using search bar and category tabs', () => {
    render(<SuperadminFeaturesOverviewPageClient />);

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
    render(<SuperadminFeaturesOverviewPageClient />);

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
    render(<SuperadminFeaturesOverviewPageClient />);

    const overrideButtons = screen.getAllByText('Manage Custom Override');
    fireEvent.click(overrideButtons[0]);

    // Modal title should appear
    expect(screen.getByText('Custom Exception Override')).toBeDefined();

    // Close button
    const closeBtn = screen.getByText('Cancel');
    fireEvent.click(closeBtn);

    expect(screen.queryByText('Custom Exception Override')).toBeNull();
  });

  it('toggles platform default switch when switch is clicked in card grid view', () => {
    render(<SuperadminFeaturesOverviewPageClient />);

    const dashboardToggle = screen.getByLabelText('Platform default toggle for Dashboard');
    expect(dashboardToggle).toBeDefined();
    expect(dashboardToggle.getAttribute('aria-checked')).toBe('true');

    // Click toggle to turn OFF
    fireEvent.click(dashboardToggle);
    expect(dashboardToggle.getAttribute('aria-checked')).toBe('false');

    // Click toggle to turn ON again
    fireEvent.click(dashboardToggle);
    expect(dashboardToggle.getAttribute('aria-checked')).toBe('true');
  });

  it('toggles library module switch when scope is set to a library', async () => {
    render(<SuperadminFeaturesOverviewPageClient />);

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
});
