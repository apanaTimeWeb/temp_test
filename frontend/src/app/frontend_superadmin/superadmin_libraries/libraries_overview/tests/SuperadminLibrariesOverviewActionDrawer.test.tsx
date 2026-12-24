// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import messages from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/locales/superadmin_libraries_overview_en.json';
import SuperadminLibrariesOverviewPageClient from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPageClient';

const { toastMock, updateLibrarySettingsMock, fetchLibraryOrganizationMock } = vi.hoisted(() => {
  const toastMock = { success: vi.fn(), error: vi.fn(), message: vi.fn() };
  const updateLibrarySettingsMock = vi.fn(async () => ({ success: true, data: { id: 'lib-1', revision: 1 } }));
  const fetchLibraryOrganizationMock = vi.fn(async () => ({
    success: true,
    data: {
      owner: 'Rajesh Sharma',
      email: 'rajesh@apex.in',
      phone: '+91 11 2341 5678',
      gstNumber: '27AABCT3518Q1ZV',
      legalBusinessName: 'Apex Reading Pvt Ltd',
      address: 'Block B, Connaught Place',
    },
  }));
  return { toastMock, updateLibrarySettingsMock, fetchLibraryOrganizationMock };
});
vi.mock('sonner', () => ({ default: toastMock, toast: toastMock, Toaster: () => null }));
vi.mock('@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api', async () => {
  const { SUPERADMIN_LIBRARIES_INITIAL_FIXTURES } = await import('@/app/frontend_superadmin/superadmin_libraries/libraries_overview/mocks/fixtures/SuperadminLibrariesOverviewMockFixtures');
  return {
    fetchLibrariesDirectory: vi.fn(async () => ({ success: true, data: SUPERADMIN_LIBRARIES_INITIAL_FIXTURES })),
    createLibraryDirectoryEntry: vi.fn(async () => ({ success: true, data: {} })),
    updateLibraryDirectoryEntry: vi.fn(async () => ({ success: true, data: {} })),
    updateLibraryStatus: vi.fn(async () => ({ success: true, data: {} })),
    updateLibrarySettings: updateLibrarySettingsMock,
    fetchLibraryPlans: vi.fn(async () => ({ success: true, data: [] })),
    fetchLibraryOrganization: fetchLibraryOrganizationMock,
  };
});

describe('SuperadminLibrariesOverviewPageClient Action Buttons & Drawer', () => {
  it('opens library view details drawer on View button click and closes cleanly', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <SuperadminLibrariesOverviewPageClient />
        </NextIntlClientProvider>
      </QueryClientProvider>
    );

    // Initial state: no drawer open
    expect(screen.queryByRole('dialog')).toBeNull();

    // Click first View button (Eye icon)
    const viewButtons = await screen.findAllByTitle('View Library Details');
    expect(viewButtons.length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.click(viewButtons[0]);
    });

    // Drawer should open and display live audited contact details (no fake branch #2 rows)
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(within(dialog).getByText('Facility Details')).toBeTruthy();
    expect(within(dialog).getByText('Contact Information')).toBeTruthy();
    await waitFor(() => {
      expect(within(dialog).getByTestId('superadmin_libraries_overview-view-email').textContent).toBe('rajesh@apex.in');
      expect(within(dialog).getByTestId('superadmin_libraries_overview-view-phone').textContent).toBe('+91 11 2341 5678');
      expect(within(dialog).getByTestId('superadmin_libraries_overview-view-owner').textContent).toBe('Rajesh Sharma');
    });
    expect(within(dialog).getByTestId('superadmin_libraries_overview-view-branches-link').getAttribute('href')).toBe(
      '/superadmin/superadmin_branches/branches_overview',
    );
    expect(within(dialog).queryByText(/Branch #2/i)).toBeNull();

    // Click Close (X) button
    const closeBtn = within(dialog).getByTitle('Close drawer');
    await act(async () => {
      fireEvent.click(closeBtn);
    });

    // Drawer should be closed
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('opens library edit drawer on Edit button click with form controls', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <SuperadminLibrariesOverviewPageClient />
        </NextIntlClientProvider>
      </QueryClientProvider>
    );

    // Click first Edit button (Edit2 icon)
    const editButtons = await screen.findAllByTitle('Edit Library Settings');
    expect(editButtons.length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.click(editButtons[0]);
    });

    // Drawer should open in edit mode with hydrated contact fields, DTO maxLengths, and read-only Plan link
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(screen.getByTestId('superadmin-libraries-libraries-superadmin-libraries-name-3')).toBeTruthy();
    expect(screen.getByTestId('superadmin-libraries-libraries-superadmin-libraries-owner-4')).toBeTruthy();
    expect(screen.getByTestId('superadmin-libraries-libraries-superadmin-libraries-phone-6').getAttribute('maxlength')).toBe('32');
    expect(screen.getByTestId('superadmin-libraries-libraries-superadmin-libraries-location-8').getAttribute('maxlength')).toBe('120');
    expect(within(dialog).getByText('SaaS Plan')).toBeTruthy();
    expect(within(dialog).getByTestId('superadmin_libraries_overview-edit-change-plan-link').getAttribute('href')).toBe(
      '/superadmin/superadmin_subscriptions/subscriptions_overview',
    );

    // Failed PUT /settings must keep Edit Settings open and surface statusCode + errorCode
    updateLibrarySettingsMock.mockResolvedValueOnce({
      success: false,
      statusCode: 409,
      errorCode: 'LIBRARIES.LIBRARY.VERSION_CONFLICT',
      error: 'Conflict',
    } as never);
    await act(async () => {
      fireEvent.click(screen.getByTestId('superadmin-libraries-libraries-applying-preview-11'));
    });
    await waitFor(() => {
      expect(within(dialog).getByRole('alert').textContent).toContain('409');
      expect(within(dialog).getByRole('alert').textContent).toContain('LIBRARIES.LIBRARY.VERSION_CONFLICT');
    });
    expect(screen.getByTestId('superadmin-libraries-libraries-superadmin-libraries-name-3')).toBeTruthy();
  });

  it('toggles library operating status and triggers success toast', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <SuperadminLibrariesOverviewPageClient />
        </NextIntlClientProvider>
      </QueryClientProvider>
    );

    // Find first toggle status button
    const toggleButtons = await screen.findAllByTestId(/toggle-library-status-preview/i);
    expect(toggleButtons.length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.click(toggleButtons[0]);
    });

    // Should call toast.success
    await waitFor(() => {
      expect(toastMock.success).toHaveBeenCalled();
    });
  });
});
