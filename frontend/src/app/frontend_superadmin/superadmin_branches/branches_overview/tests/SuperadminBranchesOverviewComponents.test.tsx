import { describe, it, expect, vi } from 'vitest';
import { NextIntlClientProvider } from 'next-intl';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import enMessages from '@/app/frontend_superadmin/superadmin_branches/branches_overview/locales/superadmin_branches_overview_en.json';
import SuperadminBranchesOverviewHeader from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewHeader';
import SuperadminBranchesOverviewKpiCards from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewKpiCards';
import SuperadminBranchesOverviewFilterBar from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewFilterBar';
import SuperadminBranchesOverviewCloseSafetyModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewCloseSafetyModal';
import SuperadminBranchesOverviewDetailsModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewDetailsModal';
import SuperadminBranchesOverviewEditModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewEditModal';
import { INITIAL_BRANCHES_DATA, SUPERADMIN_AVAILABLE_LIBRARIES } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/mocks/fixtures/superadmin_branches_overview_fixtures';

const renderWithIntl = (ui: React.ReactElement) =>
  render(<NextIntlClientProvider locale="en" messages={enMessages}>{ui}</NextIntlClientProvider>);

describe('SuperadminBranchesOverview UI Components', () => {
  it('renders Header with title and Create Branch button', () => {
    const onCreate = vi.fn();
    renderWithIntl(
      <SuperadminBranchesOverviewHeader
        onCreateBranch={onCreate}
        onExportCsv={vi.fn()}
        onExportExcel={vi.fn()}
        onPrint={vi.fn()}
      />
    );

    expect(screen.getByText(/Branch Management — Complete Control/i)).toBeInTheDocument();
    const createBtn = screen.getByRole('button', { name: /Create New Branch/i });
    expect(createBtn).toBeInTheDocument();
    fireEvent.click(createBtn);
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('renders KPI Cards with branch counts and capacity', () => {
    renderWithIntl(<SuperadminBranchesOverviewKpiCards branches={INITIAL_BRANCHES_DATA} />);
    expect(screen.getByText('Total Branches')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Suspended')).toBeInTheDocument();
    expect(screen.getAllByText(/Closed/i).length).toBeGreaterThan(0);
    expect(screen.getByText('Total Seats')).toBeInTheDocument();
  });

  it('renders FilterBar with search and dropdown controls', () => {
    const setSearch = vi.fn();
    const setSelectedLibrary = vi.fn();
    const setStatus = vi.fn();
    const onReset = vi.fn();

    renderWithIntl(
      <SuperadminBranchesOverviewFilterBar
        search=""
        setSearch={setSearch}
        selectedLibraryId="all"
        setSelectedLibraryId={setSelectedLibrary}
        statusFilter="all"
        setStatusFilter={setStatus}
        availableLibraries={SUPERADMIN_AVAILABLE_LIBRARIES}
        onReset={onReset}
        filteredCount={6}
        totalCount={6}
      />
    );

    const searchInput = screen.getByPlaceholderText(/Search by branch name/i);
    expect(searchInput).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: 'Apex' } });
    expect(setSearch).toHaveBeenCalledWith('Apex');
  });

  it('enforces pre-flight blockers in CloseSafetyModal when dues are outstanding', () => {
    const branchWithDues = INITIAL_BRANCHES_DATA.find((b) => b.memberDues > 0)!;
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    render(
      <SuperadminBranchesOverviewCloseSafetyModal
        branch={branchWithDues}
        onClose={onClose}
        onConfirmClose={onConfirm}
      />
    );

    expect(screen.getByText(/Pre-Flight Branch Closure Check/i)).toBeInTheDocument();
    expect(screen.getByText(/Closure Blocked:/i)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /Confirm Soft-Close & Archive/i });
    expect(submitBtn).toBeDisabled();
  });

  it('allows closure in CloseSafetyModal when branch has zero liabilities', () => {
    const branchNoDues = {
      ...INITIAL_BRANCHES_DATA[0],
      outstandingBooks: 0,
      memberDues: 0,
    };
    const onClose = vi.fn();
    const onConfirm = vi.fn().mockReturnValue({ success: true });

    render(
      <SuperadminBranchesOverviewCloseSafetyModal
        branch={branchNoDues}
        onClose={onClose}
        onConfirmClose={onConfirm}
      />
    );

    expect(screen.getByText(/Clean Pre-Flight:/i)).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: /Confirm Soft-Close & Archive/i });
    expect(submitBtn).toBeEnabled();

    const textarea = screen.getByPlaceholderText(/Lease expired/i);
    fireEvent.change(textarea, { target: { value: 'End of lease' } });
    fireEvent.click(submitBtn);

    expect(onConfirm).toHaveBeenCalledWith(branchNoDues.id, 'End of lease');
  });

  it('renders DetailsModal with Branch Help Desk Contact, Authorized Library Admin, and live Plan Seat/Locker quota preview', () => {
    const branch = INITIAL_BRANCHES_DATA[0];
    const onClose = vi.fn();
    const library = {
      id: branch.libraryId,
      name: branch.libraryName,
      plan: 'PRO',
      planName: 'Pro Plan',
      planTier: 'Professional' as const,
      subscriptionStatus: 'ACTIVE',
      maxBranchesAllowed: 5,
      branchLimit: 5,
      seatLimit: 300,
      lockerLimit: 60,
      currentBranchCount: 2,
      usedSeats: 110,
      usedLockers: 20,
      adminModules: {
        enabled: [{ moduleId: 'admin:seats-matrix', name: 'Seats Matrix', domain: 'seats', isCore: true }],
        locked: [{ moduleId: 'admin:lockers-matrix', name: 'Locker Matrix', domain: 'lockers', isCore: false }],
      },
      managerModules: {
        enabled: [{ moduleId: 'manager:finance-collect-fee', name: 'Collect Fee', domain: 'finance', isCore: true }],
        locked: [],
      },
    };

    render(<SuperadminBranchesOverviewDetailsModal branch={branch} library={library} onClose={onClose} />);
    expect(screen.getByText(branch.name)).toBeInTheDocument();
    expect(screen.getByText('Seat Capacity')).toBeInTheDocument();
    expect(screen.getByText('Operating Shifts')).toBeInTheDocument();
    expect(screen.getByText('Branch Help Desk Contact')).toBeInTheDocument();
    expect(screen.getByText('Library Plan: Pro Plan')).toBeInTheDocument();
    expect(screen.getByText('110 / 300')).toBeInTheDocument();
    expect(screen.getByText('20 / 60')).toBeInTheDocument();
    expect(screen.queryByText(/Allowed Branch Operational Modules/i)).not.toBeInTheDocument();
  });

  it('renders EditModal with live Plan preview, zero legacy module toggles, keeps open on API failure, and closes on success', async () => {
    const branch = INITIAL_BRANCHES_DATA[0];
    const onClose = vi.fn();
    const library = {
      id: branch.libraryId,
      name: branch.libraryName,
      plan: 'PRO',
      planName: 'Pro Plan',
      planTier: 'Professional' as const,
      subscriptionStatus: 'ACTIVE',
      maxBranchesAllowed: 5,
      branchLimit: 5,
      seatLimit: 250,
      lockerLimit: 40,
      currentBranchCount: 2,
      usedSeats: 80,
      usedLockers: 10,
    };
    const onSave = vi.fn()
      .mockResolvedValueOnce({ success: false, error: 'Update failed (409 · BRANCHES.CODE.ALREADY_EXISTS)' })
      .mockResolvedValueOnce({ success: true });

    render(<SuperadminBranchesOverviewEditModal branch={branch} library={library} isOpen onClose={onClose} onSave={onSave} />);
    expect(screen.getByText('Library Plan: Pro Plan')).toBeInTheDocument();
    expect(screen.getByText('80 / 250')).toBeInTheDocument();
    expect(screen.getByText('10 / 40')).toBeInTheDocument();
    expect(screen.queryByText(/Branch Operational Modules/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Seat Capacity/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Branch Manager/i)).not.toBeInTheDocument();
    expect(screen.getByTestId('superadmin_branches_overview-edit-features-link').getAttribute('href')).toBe(
      '/superadmin/superadmin_features/features_overview',
    );

    // Clear optional email field and submit -> fails -> stays open with inline error
    fireEvent.change(screen.getByLabelText(/Branch Help Desk Email/i), { target: { value: '' } });
    fireEvent.click(screen.getByTestId('superadmin_branches_overview-edit-submit'));

    await waitFor(() => {
      expect(screen.getByTestId('superadmin_branches_overview-edit-error')).toHaveTextContent(
        'Update failed (409 · BRANCHES.CODE.ALREADY_EXISTS)',
      );
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][1]).not.toHaveProperty('allowedModules');
    expect(onSave.mock.calls[0][1]).toMatchObject({ email: '' });

    // Retry submit -> succeeds -> closes modal
    fireEvent.click(screen.getByTestId('superadmin_branches_overview-edit-submit'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('triggers Refresh callback in Header and exposes deactivated status in FilterBar', () => {
    const onRefresh = vi.fn();
    renderWithIntl(
      <SuperadminBranchesOverviewHeader
        onCreateBranch={vi.fn()}
        onExportCsv={vi.fn()}
        onExportExcel={vi.fn()}
        onPrint={vi.fn()}
        onRefresh={onRefresh}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Refresh Branch Directory/i }));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    renderWithIntl(
      <SuperadminBranchesOverviewFilterBar
        search=""
        setSearch={vi.fn()}
        selectedLibraryId="all"
        setSelectedLibraryId={vi.fn()}
        statusFilter="all"
        setStatusFilter={vi.fn()}
        availableLibraries={SUPERADMIN_AVAILABLE_LIBRARIES}
        onReset={vi.fn()}
        filteredCount={1}
        totalCount={1}
      />
    );
    expect(screen.getByPlaceholderText(/Search by branch name/i)).toHaveAttribute('maxLength', '100');
    expect(screen.getByRole('option', { name: /Deactivated Only/i })).toBeInTheDocument();
  });
});
