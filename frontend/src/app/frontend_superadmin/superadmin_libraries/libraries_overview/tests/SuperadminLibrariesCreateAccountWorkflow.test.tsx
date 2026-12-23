// @vitest-environment jsdom
// RESPONSIBILITY: Behavioral tests for Phase 2 Create New Library Account wizard (auto-gen code, no Login ID, fixed Active admin, live DB plan picker, error retention, real receipt).
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import messages from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/locales/superadmin_libraries_overview_en.json';
import SuperadminLibrariesCreateAccountModal from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreateAccountModal';
import SuperadminLibrariesOverviewPageClient from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewPageClient';
import type { LibraryPlanOption } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

const { toastMock, mockPlans } = vi.hoisted(() => {
  const toastMock = { success: vi.fn(), error: vi.fn(), message: vi.fn() };
  const mockPlans: LibraryPlanOption[] = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Starter Live Plan',
      tierType: 'STARTER',
      normalizedTier: 'Starter',
      currency: 'INR',
      monthlyMinor: '99900',
      halfYearlyMinor: '549900',
      yearlyMinor: '999900',
      branchLimit: 2,
      memberLimit: 250,
      adminLimit: 1,
      staffLimit: 5,
      seatLimit: 150,
      lockerLimit: 40,
      freeTrial: true,
      trialDays: 14,
      isPopular: false,
      adminModules: {
        enabled: [{ moduleId: 'admin:dashboard-overview', name: 'Dashboard Overview', domain: 'dashboard', isCore: true }],
        locked: [{ moduleId: 'admin:lockers-matrix', name: 'Locker Matrix', domain: 'lockers', isCore: false }],
      },
      managerModules: {
        enabled: [{ moduleId: 'manager:finance-collect-fee', name: 'Collect Fee', domain: 'finance', isCore: true }],
        locked: [{ moduleId: 'manager:lockers-management', name: 'Lockers', domain: 'lockers', isCore: false }],
      },
    },
  ];
  return { toastMock, mockPlans };
});

vi.mock('sonner', () => ({ default: toastMock, toast: toastMock, Toaster: () => null }));
vi.mock('@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.api', async () => {
  const { SUPERADMIN_LIBRARIES_INITIAL_FIXTURES } = await import(
    '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/mocks/fixtures/SuperadminLibrariesOverviewMockFixtures'
  );
  return {
    fetchLibrariesDirectory: vi.fn(async () => ({ success: true, data: SUPERADMIN_LIBRARIES_INITIAL_FIXTURES })),
    fetchLibraryPlanOptions: vi.fn(async () => ({ success: true, data: mockPlans })),
    createLibraryDirectoryEntry: vi.fn(async () => ({
      success: true,
      data: { id: '22222222-2222-4222-8222-222222222222', revision: 2, code: 'LIB-PAT-1234', status: 'ACTIVE' },
    })),
    createLibraryAdminAccount: vi.fn(async () => ({
      success: true,
      data: { id: '33333333-3333-4333-8333-333333333333', username: 'siddharth_ab12', status: 'Active' },
    })),
    updateLibraryDirectoryEntry: vi.fn(async () => ({ success: true, data: {} })),
    updateLibraryStatus: vi.fn(async () => ({ success: true, data: {} })),
    updateLibrarySettings: vi.fn(async () => ({ success: true, data: {} })),
    fetchLibraryPlans: vi.fn(async () => ({ success: true, data: [] })),
    fetchLibraryOrganization: vi.fn(async () => ({ success: true, data: {} })),
  };
});

describe('SuperAdmin Create Library Wizard (Phase 2)', () => {
  it('opens modal from overview CTA showing read-only auto-generated library code', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <SuperadminLibrariesOverviewPageClient />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    const createBtn = await screen.findByText('Create New Library Account');
    await act(async () => { fireEvent.click(createBtn); });

    expect(screen.getByText('Section A: Library & Organization Details')).toBeTruthy();
    expect(screen.getByTestId('superadmin_libraries_overview-create-code-auto')).toBeTruthy();
    expect(screen.queryByPlaceholderText('e.g. APX-DEL-101')).toBeNull();
  });

  it('walks A -> B (no Login ID, fixed Active) -> C (live DB plan + module preview) -> D (real receipt)', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const onLibraryCreated = vi.fn(async () => ({
      libraryId: '22222222-2222-4222-8222-222222222222',
      libraryCode: 'LIB-PAT-1234',
      libraryName: 'Imperial Reading Lounge',
      status: 'ACTIVE',
      planName: 'Starter Live Plan',
      billingCycle: 'MONTHLY' as const,
      isTrial: false,
      adminCreated: true,
      adminEmail: 'siddharth@imperial.in',
      adminUsername: 'siddharth_ab12',
      adminStatus: 'Active' as const,
    }));

    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <SuperadminLibrariesCreateAccountModal isOpen={true} onClose={vi.fn()} onLibraryCreated={onLibraryCreated} />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    // Step A: Name + City (no code input required)
    fireEvent.change(screen.getByTestId('superadmin_libraries_overview-create-name-input'), {
      target: { value: 'Imperial Reading Lounge' },
    });
    fireEvent.change(screen.getByTestId('superadmin_libraries_overview-create-city-input'), {
      target: { value: 'Patna' },
    });
    await act(async () => { fireEvent.click(screen.getByText('Continue')); });

    // Step B: Verify Login ID is removed & status badge is fixed Active
    expect(screen.getByText('Section B: Main Admin Account Creation')).toBeTruthy();
    expect(screen.queryByPlaceholderText('e.g. rajesh_apex')).toBeNull();
    expect(screen.getByTestId('superadmin_libraries_overview-create-admin-status-badge').textContent).toContain('Active');

    fireEvent.change(screen.getByTestId('superadmin_libraries_overview-create-admin-name-input'), {
      target: { value: 'Siddharth Verma' },
    });
    fireEvent.change(screen.getByTestId('superadmin_libraries_overview-create-admin-email-input'), {
      target: { value: 'siddharth@imperial.in' },
    });
    await act(async () => { fireEvent.click(screen.getByText('Continue')); });

    // Step C: Live DB Plan Picker + module preview (no hardcoded Pro Tier)
    expect(screen.getByText('Section C: SaaS Plan & Module Entitlements')).toBeTruthy();
    const planCard = await screen.findByTestId('superadmin_libraries_overview-create-plan-card-11111111-1111-4111-8111-111111111111');
    await act(async () => { fireEvent.click(planCard); });

    expect(screen.getByText('Locker Matrix')).toBeTruthy();
    expect(screen.getByText('Collect Fee')).toBeTruthy();
    expect(screen.getByText('150')).toBeTruthy(); // seatLimit
    expect(screen.getByText('40')).toBeTruthy(); // lockerLimit
    await act(async () => { fireEvent.click(screen.getByText('Continue')); });

    // Step D: Review & real submit
    expect(screen.getByText('Section D: Review & Create Library Account')).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByTestId('superadmin_libraries_overview-create-submit-btn')); });

    await waitFor(() => {
      expect(screen.getByText('Library Created Successfully')).toBeTruthy();
    });
    expect(screen.getByTestId('superadmin_libraries_overview-create-receipt-code').textContent).toBe('LIB-PAT-1234');
    expect(screen.getByTestId('superadmin_libraries_overview-create-add-branch-link').getAttribute('href')).toBe(
      '/superadmin/superadmin_branches/branches_overview',
    );
    expect(onLibraryCreated).toHaveBeenCalledTimes(1);
  });

  it('keeps modal open and shows alert when backend creation fails', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const failingCreate = vi.fn(async () => { throw new Error('500 failed'); });

    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={messages}>
          <SuperadminLibrariesCreateAccountModal isOpen={true} onClose={vi.fn()} onLibraryCreated={failingCreate} />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByTestId('superadmin_libraries_overview-create-name-input'), { target: { value: 'Fail Lib' } });
    fireEvent.change(screen.getByTestId('superadmin_libraries_overview-create-city-input'), { target: { value: 'Delhi' } });
    await act(async () => { fireEvent.click(screen.getByText('Continue')); });
    fireEvent.change(screen.getByTestId('superadmin_libraries_overview-create-admin-name-input'), { target: { value: 'Fail Admin' } });
    fireEvent.change(screen.getByTestId('superadmin_libraries_overview-create-admin-email-input'), { target: { value: 'fail@example.test' } });
    await act(async () => { fireEvent.click(screen.getByText('Continue')); });
    const planCard = await screen.findByTestId('superadmin_libraries_overview-create-plan-card-11111111-1111-4111-8111-111111111111');
    await act(async () => { fireEvent.click(planCard); });
    await act(async () => { fireEvent.click(screen.getByText('Continue')); });
    await act(async () => { fireEvent.click(screen.getByTestId('superadmin_libraries_overview-create-submit-btn')); });

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Library create nahi ho saki');
    });
    expect(screen.queryByText('Library Created Successfully')).toBeNull();
  });
});
