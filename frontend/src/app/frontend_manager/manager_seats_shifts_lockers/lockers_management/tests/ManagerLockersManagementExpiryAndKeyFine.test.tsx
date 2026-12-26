import { fireEvent,render,screen } from '@testing-library/react';
import { describe,expect,it,vi } from 'vitest';
import { ManagerLockersManagementLostKeyModal } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementLostKeyModal';
import { ManagerLockersManagementAssignModal } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementAssignModal';
import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/mocks/manager_lockers_management_fixtures/ManagerLockersManagementSampleFixtures';

describe('Lockers Management - Plan Expiry and Lost Key Fine Direct Flow', () => {
  const mockOccupiedLocker: Locker = {
    id: '10',
    lockerId: 'B04',
    status: 'Occupied',
    assignedTo: 'Maria Vargas',
    studentId: 'LIB-055',
    assignedSince: '2024-09-15',
    keyNumber: 'KEY-B04',
    expiryDate: '2026-10-15', // Past date -> plan expired
    seatNo: 'S-05',
  };

  const mockFreeLocker: Locker = {
    id: '2',
    lockerId: 'A02',
    status: 'Free',
    assignedTo: '—',
    studentId: '—',
    assignedSince: '—',
    keyNumber: 'KEY-A02',
  };

  const testPolicy = {
    id: 'pol-1',
    branchId: null,
    source: 'library' as const,
    monthlyRentMinor: 20000,
    securityDepositMinor: 50000,
    lostKeyFeeMinor: 15000,
    lateFeePerDayMinor: 1000,
    currency: 'INR',
  };

  it('renders lost key modal with key number, policy fine, and remarks', () => {
    const handleConfirm = vi.fn();
    const handleClose = vi.fn();

    render(
      <ManagerLockersManagementLostKeyModal
        isOpen={true}
        onClose={handleClose}
        locker={{ ...mockOccupiedLocker, heldDepositMinor: 50000 }}
        policy={testPolicy}
        onConfirmLostKey={handleConfirm}
      />
    );

    // Verify dialog header and details
    expect(screen.getByText(/Report Lost Key & Impose Fine/i)).toBeInTheDocument();
    expect(screen.getAllByText(/KEY-B04/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Maria Vargas/i).length).toBeGreaterThanOrEqual(1);

    // Default fine comes from configured policy (150)
    const fineInput = screen.getByTestId('manager-lost-key-fine-input') as HTMLInputElement;
    expect(fineInput.value).toBe('150');

    const remarksInput = screen.getByTestId('manager-lost-key-remarks-input');
    fireEvent.change(remarksInput, { target: { value: 'Re-keyed lock #B04' } });

    // Confirm submission
    const confirmBtn = screen.getByTestId('manager-confirm-lost-key-fine-btn');
    fireEvent.click(confirmBtn);

    expect(handleConfirm).toHaveBeenCalledWith('B04', 150, true, true, 'Re-keyed lock #B04');
  });

  it('defaults fine to 0 and disables deposit deduction when policy and heldDepositMinor are missing', () => {
    const handleConfirm = vi.fn();
    const handleClose = vi.fn();

    render(
      <ManagerLockersManagementLostKeyModal
        isOpen={true}
        onClose={handleClose}
        locker={mockOccupiedLocker}
        onConfirmLostKey={handleConfirm}
      />
    );

    const fineInput = screen.getByTestId('manager-lost-key-fine-input') as HTMLInputElement;
    expect(fineInput.value).toBe('0');
    fireEvent.change(fineInput, { target: { value: '250' } });

    const vacateCheckbox = screen.getByTestId('manager-lost-key-vacate-checkbox');
    fireEvent.click(vacateCheckbox); // uncheck vacateNow

    const confirmBtn = screen.getByTestId('manager-confirm-lost-key-fine-btn');
    fireEvent.click(confirmBtn);

    expect(handleConfirm).toHaveBeenCalledWith('B04', 250, false, false, undefined);
  });

  it('captures key tag and links plan expiry date when allotting a free locker', () => {
    const handleAssign = vi.fn();
    const handleClose = vi.fn();
    const dialogRef = { current: null };

    render(
      <ManagerLockersManagementAssignModal
        locker={mockFreeLocker}
        dialogRef={dialogRef}
        students={[{ uuid: 'mem-101', name: 'Aarav Sharma', smartId: 'LIB-101', exam: 'UPSC', plan: 'Morning' }]}
        onClose={handleClose}
        onAssign={handleAssign}
      />
    );

    expect(screen.getByText(/Allot Locker #A02/i)).toBeInTheDocument();

    // Verify key tag input is populated
    const keyInput = screen.getByTestId('manager-assign-key-number-input') as HTMLInputElement;
    expect(keyInput.value).toBe('KEY-A02');

    // Select student
    const studentSearchInput = screen.getByPlaceholderText(/Search student by name/i);
    fireEvent.focus(studentSearchInput);
    fireEvent.change(studentSearchInput, { target: { value: 'Aarav' } });

    const studentOption = screen.getByText(/Aarav Sharma/i);
    fireEvent.click(studentOption);

    // Verify submit button is enabled and triggers callback with key number and expiry
    const submitBtn = screen.getByRole('button', { name: /Confirm Allotment/i });
    fireEvent.click(submitBtn);

    expect(handleAssign).toHaveBeenCalledWith(
      'Aarav Sharma',
      'LIB-101',
      'KEY-A02',
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
    );
  });
});
