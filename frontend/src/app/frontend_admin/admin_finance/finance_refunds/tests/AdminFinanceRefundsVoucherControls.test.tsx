import { fetchAdminFinanceRefunds } from '@/app/frontend_admin/admin_finance/finance_refunds/api/admin_finance_refunds_api';
import { ADMIN_FINANCE_REFUNDS_API } from '@/app/frontend_admin/admin_finance/finance_refunds/config/admin_finance_refunds.url_config';
import { AdminFinanceRefundDetailModal } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDetailModal';
import { AdminFinanceRefundDisburseModal } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundDisburseModal';
import { AdminFinanceRefundsTable } from '@/app/frontend_admin/admin_finance/finance_refunds/components/AdminFinanceRefundsTable';
import type { AdminFinanceRefund } from '@/app/frontend_admin/admin_finance/finance_refunds/types/AdminFinanceRefundsComponentTypes';
import {
  filterRefundsByScope,
  mapAdminFinanceRefund,
} from '@/app/frontend_admin/admin_finance/finance_refunds/utils/adminFinanceRefundsScope';
import { mswTestServer } from '@/app/frontend_admin/test/mswServer';
import { fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

describe('AdminFinanceRefundDetailModal & Table Controls', () => {
  const mockRefund: AdminFinanceRefund = {
    id: 'ref-001',
    studentName: 'Aditi Rao',
    smartId: 'SL-DT-1002',
    studentPhone: '9876543220',
    exitDate: '2026-04-12',
    depositHeld: 2500,
    deductionAmount: 500,
    netRefund: 2000,
    status: 'approved',
    branchName: 'Downtown Central',
    paymentMethod: 'UPI (GPay)',
  };

  it('renders Notify Student and Download PDF in Refund Detail Modal', () => {
    render(
      <AdminFinanceRefundDetailModal
        refund={mockRefund}
        isOpen={true}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Notify Student/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download PDF/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Print Voucher/i })).toBeTruthy();
  });

  it('renders voucher download and WhatsApp notify action triggers in Refunds table', () => {
    render(
      <AdminFinanceRefundsTable
        refunds={[mockRefund]}
        isPending={false}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        onViewDetail={vi.fn()}
      />,
    );

    expect(screen.getAllByLabelText(/Download refund voucher for Aditi Rao/i).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/Send notification to Aditi Rao/i)).toBeTruthy();
  });

  it('opens disburse modal, accepts Transaction UTR and generates refund receipt', () => {
    const approvedRefund: AdminFinanceRefund = {
      id: 'REF-7801',
      studentName: 'Kunal Singhal',
      smartId: 'SL-2026-092',
      depositHeld: 2000,
      deductionAmount: 500,
      netRefund: 1500,
      status: 'approved',
      paymentMethod: 'UPI',
      branchName: 'Downtown Central',
    };
    const onConfirm = vi.fn();

    render(
      <AdminFinanceRefundDisburseModal
        refund={approvedRefund}
        isOpen={true}
        onClose={vi.fn()}
        onConfirmDisburse={onConfirm}
      />,
    );

    expect(screen.getByText('Record Refund Transfer')).toBeDefined();
    expect(screen.getByText('₹1,500.00')).toBeDefined();

    const utrInput = screen.getByLabelText(/Transaction UTR/i);
    fireEvent.change(utrInput, { target: { value: '410982349120' } });

    const submitBtn = screen.getByTestId('admin-confirm-refund-transfer-btn');
    fireEvent.click(submitBtn);

    expect(onConfirm).toHaveBeenCalledWith(
      'REF-7801',
      expect.objectContaining({
        transactionUtr: '410982349120',
        paymentMethod: 'UPI Transfer',
        receiptNumber: expect.stringContaining('RCT-REF-'),
      }),
    );
  });

  it('converts minor-unit refunds accurately in disburse modal and avoids hardcoded fake fallbacks in detail modal', () => {
    const minorRefund: AdminFinanceRefund = {
      id: 'REF-MINOR-1',
      studentName: 'Aarav Patel',
      smartId: 'SL-9001',
      depositHeld: 250000,
      deductionAmount: 50000,
      netRefund: 200000,
      currencyCode: 'INR',
      amountUnit: 'minor',
      status: 'processed',
      branchName: 'Main Branch',
    };

    const { rerender } = render(
      <AdminFinanceRefundDisburseModal
        refund={minorRefund}
        isOpen={true}
        onClose={vi.fn()}
        onConfirmDisburse={vi.fn()}
      />,
    );
    expect(screen.getByText('₹2,000.00')).toBeDefined();

    rerender(
      <AdminFinanceRefundDetailModal
        refund={minorRefund}
        isOpen={true}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByText('412398572104')).toBeNull();
  });

  it('normalizes DISBURSED status, preserves undefined contacts instead of fake fallbacks, and filters by real dates', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost');
    mswTestServer.use(
      http.get(ADMIN_FINANCE_REFUNDS_API.LIST, () =>
        HttpResponse.json({
          success: true,
          message: 'Refunds fetched.',
          data: [
            {
              id: 'ref-db-1',
              studentName: 'Riya Verma',
              smartId: 'MEM-101',
              depositHeldMinor: 200000,
              deductionAmountMinor: 0,
              refundAmountMinor: 200000,
              currencyCode: 'INR',
              amountUnit: 'minor',
              status: 'DISBURSED',
              processedDate: '2026-04-10',
              branchId: 'branch-1',
              branchName: 'North Wing',
            },
            {
              id: 'ref-db-2',
              studentName: 'Karan Mehta',
              smartId: 'MEM-102',
              depositHeldMinor: 150000,
              deductionAmountMinor: 0,
              refundAmountMinor: 150000,
              currencyCode: 'INR',
              amountUnit: 'minor',
              status: 'REQUESTED',
              exitDate: '2026-03-01',
              branchId: 'branch-2',
              branchName: 'South Wing',
            },
          ],
          requestId: 'req-refunds-regression',
        }),
      ),
    );

    const rows = await fetchAdminFinanceRefunds({ branchId: 'ALL', limit: 100 });
    expect(rows.map((r) => r.status)).toEqual(['processed', 'pending']);

    const mapped = rows.map(mapAdminFinanceRefund);
    expect(mapped[0].studentPhone).toBeUndefined();
    expect(mapped[0].studentEmail).toBeUndefined();

    const scoped = filterRefundsByScope(mapped, {
      selectedBranchId: 'ALL',
      selectedBranch: null,
      isAllBranches: false,
      timeRange: 'custom',
      customStartDate: '2026-04-01',
      customEndDate: '2026-04-30',
      statusFilter: 'all',
      search: '',
    });
    expect(scoped.timeFiltered.map((r) => r.id)).toEqual(['ref-db-1']);
    vi.unstubAllEnvs();
  });
});
