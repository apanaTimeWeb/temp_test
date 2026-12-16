import { AdminStaffPayrollPage } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollPage';
import { ADMIN_STAFF_PAYROLL_FIXTURES } from '@/app/frontend_admin/admin_staff/staff_payroll/mocks/fixtures/admin_staff_payroll.fixtures';
import { AdminStaffPayrollHarness } from '@/app/frontend_admin/admin_staff/staff_payroll/tests/harness/AdminStaffPayrollHarness';
import { normalizePayrollRecords } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollNormalizer';
import { disburseAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import { fireEvent,render,screen,waitFor } from '@testing-library/react';
import { afterEach,describe,expect,it,vi } from 'vitest';

vi.mock('@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api', () => ({
  fetchAdminStaffPayroll: vi.fn(async () => ({
    success: true,
    message: 'OK',
    requestId: 'req-payroll-1',
    data: ADMIN_STAFF_PAYROLL_FIXTURES.map((r) => ({ ...r, month: new Date().toISOString().slice(0, 7) })),
  })),
  disburseAdminStaffPayroll: vi.fn(async () => ({
    success: true,
    message: 'OK',
    requestId: 'req-payroll-2',
    data: {},
  })),
}));

describe('AdminStaffPayrollRegressionSuite', () => {
  afterEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', window.location.pathname);
  });
  it('renders page header, KPI summary cards, and default salary table', async () => {
    render(
      <AdminStaffPayrollHarness>
        <AdminStaffPayrollPage />
      </AdminStaffPayrollHarness>
    );

    expect(screen.getByText('Staff Payroll & Salaries')).toBeDefined();
    expect(screen.getByText('Total Payroll')).toBeDefined();
    expect(screen.getAllByText('Disbursed').length).toBeGreaterThan(0);
    expect(screen.getByText('Pending')).toBeDefined();

    expect(await screen.findByText('Vikramaditya Sharma')).toBeDefined();
    expect(screen.getByText('Pooja Verma')).toBeDefined();
  });

  it('filters payroll records when searching by name', async () => {
    render(
      <AdminStaffPayrollHarness>
        <AdminStaffPayrollPage />
      </AdminStaffPayrollHarness>
    );

    await screen.findByText('Vikramaditya Sharma');
    const searchInput = screen.getByPlaceholderText('Search by staff name, ID, or role...');
    fireEvent.change(searchInput, { target: { value: 'Pooja' } });

    expect(screen.getByText('Pooja Verma')).toBeDefined();
    expect(screen.queryByText('Vikramaditya Sharma')).toBeNull();
  });

  it('opens and closes the double-verification disbursal modal', async () => {
    render(
      <AdminStaffPayrollHarness>
        <AdminStaffPayrollPage />
      </AdminStaffPayrollHarness>
    );

    await screen.findByText('Pooja Verma');
    const disburseButtons = screen.getAllByRole('button', { name: 'Disburse Salary' });
    const activeDisburseBtn = disburseButtons.find((btn) => !btn.hasAttribute('disabled'))!;
    fireEvent.click(activeDisburseBtn);

    expect(screen.getByText('Confirm Staff Salary Disbursal')).toBeDefined();
    expect(screen.getByText(/Double-verification check/i)).toBeDefined();
    expect(screen.getByText('Authorize & Disburse')).toBeDefined();

    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelBtn);

    expect(screen.queryByText('Confirm Staff Salary Disbursal')).toBeNull();
  });

  it('opens and renders the printable monthly employee pay slip dialog', async () => {
    render(
      <AdminStaffPayrollHarness>
        <AdminStaffPayrollPage />
      </AdminStaffPayrollHarness>
    );

    await screen.findByText('Vikramaditya Sharma');
    const slipButtons = screen.getAllByRole('button', { name: 'View Salary Slip' });
    fireEvent.click(slipButtons[0]);

    expect(screen.getByText('Monthly Employee Pay Slip')).toBeDefined();
    expect(screen.getByText('Library Administrative Services — Central Payroll')).toBeDefined();
    expect(screen.getByText('Print Pay Slip')).toBeDefined();

    const closeBtn = screen.getByRole('button', { name: 'Close' });
    fireEvent.click(closeBtn);

    expect(screen.queryByText('Monthly Employee Pay Slip')).toBeNull();
  });

  it('normalizes live backend minor-unit payroll DTOs accurately to rupees with bankDetails & roleLabel', () => {
    const normalized = normalizePayrollRecords([
      {
        id: 'pay-live-1',
        staffId: '33333333-3333-4333-8333-333333333333',
        staffCode: 'STF-MGR-09',
        staffName: 'Suresh Iyer',
        roleLabel: 'Branch Manager',
        branchId: 'BR-001',
        branchName: 'Downtown Central',
        payrollMonth: '2026-12',
        grossAmountMinor: '2800000',
        allowancesMinor: '350000',
        deductionsMinor: '100000',
        advanceSalaryDeductionMinor: '200000',
        netAmountMinor: '2850000',
        status: 'PENDING',
        bankDetails: { accountNoMasked: 'XXXX4819', ifsc: 'HDFC0001248', bankName: 'HDFC Bank' },
        attendanceStats: { totalWorkingDays: 26, presentDays: 25, absentDays: 1, leavesTaken: 0 },
      },
    ]);

    expect(normalized[0]).toMatchObject({
      staffId: 'STF-MGR-09',
      role: 'Branch Manager',
      month: '2026-12',
      baseSalary: 28000,
      allowances: 3500,
      deductions: 1000,
      advanceSalaryDeduction: 2000,
      netPayable: 28500,
      bankDetails: { accountNoMasked: 'XXXX4819', ifsc: 'HDFC0001248', bankName: 'HDFC Bank' },
    });
  });

  it('bulk disburse only targets PENDING rows (excluding ON_HOLD) and status dropdown filters rows', async () => {
    render(
      <AdminStaffPayrollHarness>
        <AdminStaffPayrollPage />
      </AdminStaffPayrollHarness>,
    );

    await screen.findByText('Pooja Verma');

    const bulkBtn = screen.getByTestId('admin-staff-payroll-bulk-disburse-btn');
    // Fixture has 3 PENDING (pay-002, pay-003, pay-005) and 1 ON_HOLD (pay-006)
    expect(bulkBtn.textContent).toContain('Bulk Disburse (3)');

    fireEvent.click(bulkBtn);
    await waitFor(() => {
      expect(disburseAdminStaffPayroll).toHaveBeenCalledTimes(3);
    });

    const statusSelect = screen.getByLabelText('Filter Status');
    fireEvent.change(statusSelect, { target: { value: 'ON_HOLD' } });
    expect(screen.getByText('Deepak Choudhary')).toBeDefined();
    expect(screen.queryByText('Pooja Verma')).toBeNull();
  });
});
