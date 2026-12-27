import { fireEvent,render,screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe,expect,it,vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import depositsEn from '@/app/frontend_admin/admin_finance/finance_security_deposits/locales/admin_finance_security_deposits_en.json';
import {
  fetchAdminSecurityDeposits,
  settleAdminSecurityDeposit,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/api/admin_finance_security_deposits.api';
import { AdminFinanceSecurityDepositsDeductionModal } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsDeductionModal';
import { AdminFinanceSecurityDepositsKpis } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsKpis';
import { AdminFinanceSecurityDepositsRefundModal } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsRefundModal';
import { AdminFinanceSecurityDepositsTable } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsTable';
import { ADMIN_FINANCE_SECURITY_DEPOSITS_API } from '@/app/frontend_admin/admin_finance/finance_security_deposits/config/admin_finance_security_deposits.url_config';
import type { AdminFinanceSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { filterDepositsByTimeHorizon } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/adminFinanceSecurityDepositsExports';
import { mapDepositRow } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/adminFinanceSecurityDepositsMapper';
import { mswTestServer } from '@/app/frontend_admin/test/mswServer';

describe('AdminFinanceSecurityDeposits Components', () => {
  const sampleDeposits: AdminFinanceSecurityDeposit[] = [
    {
      id: 1,
      studentName: 'Rahul Kumar',
      smartId: 'STU101',
      depositAmount: 1500,
      collectedBy: 'Admin (System)',
      collectedDate: '2026-03-15',
      deductionAmount: 0,
      status: 'held',
      seat: 'A-12',
      phone: '9876543210',
      branch: 'Downtown Central',
    },
    {
      id: 2,
      studentName: 'Priya Singh',
      smartId: 'STU102',
      depositAmount: 2000,
      collectedBy: 'Branch Manager',
      collectedDate: '2026-03-20',
      deductionAmount: 150,
      deductionReason: 'Locker Key Lost',
      status: 'held',
      seat: 'B-05',
      phone: '9876543211',
      branch: 'Downtown Central',
    },
    {
      id: 3,
      studentName: 'Aman Verma',
      smartId: 'STU103',
      depositAmount: 1500,
      collectedBy: 'Admin Desk',
      collectedDate: '2026-02-10',
      deductionAmount: 0,
      status: 'refunded',
      refundedDate: '2026-04-08',
      seat: 'C-18',
      phone: '9876543212',
      branch: 'North Hub',
    },
  ];

  it('renders KPI metrics correctly', () => {
    render(
      <NextIntlClientProvider locale="en" messages={depositsEn}>
        <AdminFinanceSecurityDepositsKpis
          deposits={sampleDeposits}
          timeHorizonLabel="All Time"
        />
      </NextIntlClientProvider>
    );

    expect(screen.getByText('Active Escrow Pool')).toBeInTheDocument();
    expect(screen.getByText('Forfeited Deposits')).toBeInTheDocument();
    expect(screen.getByText('Damages & Deductions')).toBeInTheDocument();
    expect(screen.getByText('Disbursed Refunds')).toBeInTheDocument();

    // 1500 + (2000 - 150) = 3350.00 in escrow
    expect(screen.getByText('₹3,350.00')).toBeInTheDocument();
    expect(screen.getByText('₹3,350.00')).toHaveClass('tabular-nums');
    // 150.00 deduction
    expect(screen.getByText('₹150.00')).toBeInTheDocument();
    // 1 refunded
    expect(screen.getByText('1 Returned')).toBeInTheDocument();
  });

  it('renders deposits ledger table with sort and action triggers', () => {
    const onToggleSort = vi.fn();
    const onOpenRefund = vi.fn();
    const onOpenDeduct = vi.fn();

    render(
      <AdminFinanceSecurityDepositsTable
        filtered={sampleDeposits}
        paginated={sampleDeposits}
        sortField={null}
        sortDirection="asc"
        onToggleSort={onToggleSort}
        onOpenRefund={onOpenRefund}
        onOpenDeduct={onOpenDeduct}
        startItem={1}
        endItem={3}
        totalRows={3}
        pageSize={10}
        onPageSizeChange={vi.fn()}
        effectivePage={0}
        pageCount={1}
        onPrevPage={vi.fn()}
        onNextPage={vi.fn()}
        labels={{
          student: 'Student Details',
          seatBranch: 'Seat & Branch',
          deposit: 'Deposit Amount',
          status: 'Status',
          collectedBy: 'Collected By',
          collectedDate: 'Collected Date',
          deduction: 'Deductions',
          refundedDate: 'Refund Date / Net',
          actions: 'Actions',
          noDeposits: 'No security deposits found',
        }}
      />
    );

    expect(screen.getAllByText('Rahul Kumar').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Priya Singh').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Aman Verma').length).toBeGreaterThan(0);
    expect(screen.getAllByText('₹1,500').length).toBeGreaterThan(0);
    expect(screen.getAllByText('••••••3210').length).toBeGreaterThan(0);

    // Click Refund button on first row
    const refundButtons = screen.getAllByRole('button', { name: /^Refund$/i });
    fireEvent.click(refundButtons[0]);
    expect(onOpenRefund).toHaveBeenCalledWith(sampleDeposits[0]);

    // Click Deduct button
    const deductButtons = screen.getAllByRole('button', { name: /^Deduct$/i });
    fireEvent.click(deductButtons[0]);
    expect(onOpenDeduct).toHaveBeenCalledWith(sampleDeposits[0]);
  });

  it('handles exit clearance checklist and verifies refund button state', () => {
    const handleClose = vi.fn();
    const handleConfirmRefund = vi.fn((e) => e.preventDefault());

    render(
      <AdminFinanceSecurityDepositsRefundModal
        refundTarget={sampleDeposits[0]}
        onClose={handleClose}
        refundMode="upi"
        onRefundModeChange={vi.fn()}
        refundRef=""
        onRefundRefChange={vi.fn()}
        onConfirmRefund={handleConfirmRefund}
      />
    );

    expect(screen.getByText('Exit Clearance & Deposit Refund')).toBeInTheDocument();
    expect(screen.getByText('Exit Clearance Checklist')).toBeInTheDocument();

    // Submit button should be disabled until all checklist items are checked
    const submitBtn = screen.getByRole('button', { name: /Confirm & Disburse/i });
    expect(submitBtn).toBeDisabled();

    // Click Check All
    const checkAllBtn = screen.getByText('Check All');
    fireEvent.click(checkAllBtn);

    // Now submit button should be enabled
    expect(submitBtn).not.toBeDisabled();
  });

  it('maps backend depositAmountMinor, deductionAmountMinor, seatCode, studentPhone, and branchName accurately', () => {
    const uuidMap: Record<number, string> = {};
    const mapped = mapDepositRow(
      {
        id: 'dep-uuid-1',
        studentName: 'Kavya Nair',
        smartId: 'SL-777',
        depositAmountMinor: '250000',
        deductionAmountMinor: '25000',
        currency: 'USD',
        collectedBy: 'Desk Officer',
        collectedDate: '2026-04-05',
        deductionReason: 'Chair damage',
        seatCode: 'C-04',
        studentPhone: '9876501234',
        branchName: 'South Campus',
        status: 'HELD',
      },
      0,
      undefined,
      uuidMap,
    );

    expect(uuidMap[mapped.id]).toBe('dep-uuid-1');
    expect(mapped.depositAmount).toBe(2500);
    expect(mapped.deductionAmount).toBe(250);
    expect(mapped.currency).toBe('USD');
    expect(mapped.seat).toBe('C-04');
    expect(mapped.phone).toBe('9876501234');
    expect(mapped.branch).toBe('South Campus');
    expect(mapped.status).toBe('held');
  });

  it('filters deposits by calendar date range and persists HELD partial deductions via settle API', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost');
    let lastPatchBody: Record<string, unknown> | null = null;
    mswTestServer.use(
      http.get(ADMIN_FINANCE_SECURITY_DEPOSITS_API.LIST, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              id: 'dep-100',
              studentName: 'Rohan Sharma',
              smartId: 'SL-100',
              depositAmountMinor: '150000',
              deductionAmountMinor: '0',
              currency: 'INR',
              collectedBy: 'Admin',
              collectedDate: '2026-04-10',
              status: 'HELD',
            },
          ],
          requestId: 'req-dep-list',
        }),
      ),
      http.patch(ADMIN_FINANCE_SECURITY_DEPOSITS_API.SETTLE('dep-100'), async ({ request }) => {
        lastPatchBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          success: true,
          data: { id: 'dep-100', status: 'HELD' },
          requestId: 'req-dep-settle',
        });
      }),
    );

    const apiRows = await fetchAdminSecurityDeposits({ branchId: 'ALL', dateFrom: '2026-04-01', dateTo: '2026-04-30' });
    expect(apiRows).toHaveLength(1);
    const uuidMap: Record<number, string> = {};
    const mapped = apiRows.map((row, idx) => mapDepositRow(row as Record<string, unknown>, idx, undefined, uuidMap));
    expect(filterDepositsByTimeHorizon(mapped, 'custom', '2026-04-01', '2026-04-30')).toHaveLength(1);
    expect(filterDepositsByTimeHorizon(mapped, 'custom', '2026-05-01', '2026-05-31')).toHaveLength(0);

    await settleAdminSecurityDeposit(
      'dep-100',
      { status: 'HELD', deductionAmountMinor: 15000, deductionReason: 'Locker Key Lost' },
      '11111111-1111-4111-8111-111111111111',
    );
    expect(lastPatchBody).toEqual({
      status: 'HELD',
      deductionAmountMinor: 15000,
      deductionReason: 'Locker Key Lost',
    });
    vi.unstubAllEnvs();
  });

  it('uses DB lostKeyFeeMinor in deduction modal without hardcoded defaults and pins table Actions cleanly', () => {
    const uuidMap: Record<number, string> = {};
    const withFee = mapDepositRow(
      { id: 'dep-fee-1', studentName: 'Asha', smartId: 'SL-1', depositAmountMinor: '100000', deductionAmountMinor: '0', lostKeyFeeMinor: '27500', status: 'HELD' },
      0,
      undefined,
      uuidMap,
    );
    expect(withFee.lostKeyFeeMinor).toBe(275);

    const onAmountChange = vi.fn();
    const onReasonChange = vi.fn();
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={depositsEn}>
        <AdminFinanceSecurityDepositsDeductionModal
          deductionTarget={withFee}
          onClose={vi.fn()}
          deductionReason="Desk or Chair Damage"
          onDeductionReasonChange={onReasonChange}
          deductionAmount=""
          onDeductionAmountChange={onAmountChange}
          onConfirmDeduction={vi.fn()}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole('option', { name: 'Desk or Chair Damage' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Lost Library RFID Smart ID' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Locker Key Lost \(₹275\)/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Deduction Reason/i), { target: { value: 'Locker Key Lost' } });
    expect(onAmountChange).toHaveBeenCalledWith('275');

    rerender(
      <NextIntlClientProvider locale="en" messages={depositsEn}>
        <AdminFinanceSecurityDepositsDeductionModal
          deductionTarget={{ ...withFee, lostKeyFeeMinor: null }}
          onClose={vi.fn()}
          deductionReason="Locker Key Lost"
          onDeductionReasonChange={onReasonChange}
          deductionAmount=""
          onDeductionAmountChange={onAmountChange}
          onConfirmDeduction={vi.fn()}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText(/No branch locker policy fee configured/i)).toBeInTheDocument();

    const { container } = render(
      <AdminFinanceSecurityDepositsTable
        filtered={[withFee]}
        paginated={[withFee]}
        sortField={null}
        sortDirection="asc"
        onToggleSort={vi.fn()}
        onOpenRefund={vi.fn()}
        onOpenDeduct={vi.fn()}
        startItem={1}
        endItem={1}
        totalRows={1}
        pageSize={10}
        onPageSizeChange={vi.fn()}
        effectivePage={0}
        pageCount={1}
        onPrevPage={vi.fn()}
        onNextPage={vi.fn()}
        labels={{ student: 'Student', seatBranch: 'Seat', deposit: 'Deposit', status: 'Status', collectedBy: 'By', collectedDate: 'Date', deduction: 'Ded', refundedDate: 'Net', actions: 'Actions', noDeposits: 'None' }}
      />,
    );
    const table = container.querySelector('table');
    expect(table?.className).not.toContain('min-w-max');
    const actionsTh = screen.getByRole('columnheader', { name: 'Actions' });
    expect(actionsTh.className).toContain('sticky');
    expect(actionsTh.className).toContain('end-0');
  });
});
