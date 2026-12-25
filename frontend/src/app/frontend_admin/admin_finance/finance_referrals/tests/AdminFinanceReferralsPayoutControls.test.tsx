import { AdminFinanceReferralPayoutVoucherModal } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralPayoutVoucherModal';
import { AdminFinanceReferralsKpiCards } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsKpiCards';
import { AdminFinanceReferralsRedeemModal } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsRedeemModal';
import { AdminFinanceReferralsTable } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsTable';
import type { AdminFinanceDemoReferrer, ReferralPayoutVoucher } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { mapReferrerRow } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsMapper';
import { buildReferralVoucherPrintHtml } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsPrintHtml';
import { toast } from '@/lib/toast';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const getCurrentUserMock = vi.fn<() => { libraryName?: string } | null>(() => ({ libraryName: 'Apex Study Hub' }));

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => getCurrentUserMock(),
}));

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

describe('AdminFinanceReferrals Controls & Payout Flows', () => {
  const mockReferrer: AdminFinanceDemoReferrer = {
    id: 1,
    name: 'Rahul Kumar',
    smartId: 'STU101',
    referredNames: ['Priya S', 'Aman V'],
    bonusEarned: 50000,
    redeemed: 30000,
    balance: 20000,
    branch: 'Downtown Central',
  };

  it('renders Redeem button on referrer table row when balance > 0', () => {
    const handleRedeem = vi.fn();
    render(
      <AdminFinanceReferralsTable
        paginatedReferrers={[mockReferrer]}
        filteredCount={1}
        page={0}
        pageSize={10}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        isLoading={false}
        sortField={null}
        sortDirection="asc"
        onToggleSort={vi.fn()}
        expandedId={null}
        onToggleExpand={vi.fn()}
        onRedeem={handleRedeem}
      />,
    );

    const redeemBtn = screen.getByRole('button', { name: /Redeem referral bonus for Rahul Kumar/i });
    expect(redeemBtn).toBeTruthy();
    fireEvent.click(redeemBtn);
    expect(handleRedeem).toHaveBeenCalledWith(mockReferrer);
  });

  it('shows Settled badge when balance is 0', () => {
    const settledReferrer: AdminFinanceDemoReferrer = {
      ...mockReferrer,
      id: 2,
      redeemed: 50000,
      balance: 0,
    };

    render(
      <AdminFinanceReferralsTable
        paginatedReferrers={[settledReferrer]}
        filteredCount={1}
        page={0}
        pageSize={10}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
        isLoading={false}
        sortField={null}
        sortDirection="asc"
        onToggleSort={vi.fn()}
        expandedId={null}
        onToggleExpand={vi.fn()}
      />,
    );

    expect(screen.getByText(/Settled/i)).toBeTruthy();
  });

  it('handles fee adjustment and cash/upi in AdminFinanceReferralsRedeemModal', () => {
    const handleConfirm = vi.fn();
    render(
      <AdminFinanceReferralsRedeemModal
        referrer={mockReferrer}
        isOpen={true}
        onClose={vi.fn()}
        onConfirmRedeem={handleConfirm}
      />,
    );

    expect(screen.getByText(/Disburse Referral Bonus/i)).toBeTruthy();
    expect(screen.getByText(/Adjust in Next Fee/i)).toBeTruthy();
    expect(screen.getByText(/Disburse Cash \/ UPI/i)).toBeTruthy();

    const submitBtn = screen.getByRole('button', { name: /Confirm Disbursement/i });
    fireEvent.click(submitBtn);

    expect(handleConfirm).toHaveBeenCalledWith(1, 20000, 'fee_adjustment', expect.any(String), expect.anything());
  });

  it('allows redeeming bonus by adjusting into next month fee with Credit Note', () => {
    const referrer: AdminFinanceDemoReferrer = {
      id: 101,
      name: 'Aditya Verma',
      smartId: 'SL-2026-081',
      referredNames: ['Pooja Sharma', 'Kunal Shah', 'Vikas Mehra'],
      bonusEarned: 150000,
      redeemed: 100000,
      balance: 50000,
      branch: 'Downtown Central',
    };
    const onConfirm = vi.fn();

    render(
      <AdminFinanceReferralsRedeemModal
        referrer={referrer}
        isOpen={true}
        onClose={vi.fn()}
        onConfirmRedeem={onConfirm}
      />,
    );

    expect(screen.getByText(/Adjust in Next Fee/i)).toBeDefined();
    expect(screen.getByText(/Generated Invoice Credit Note:/i)).toBeDefined();

    fireEvent.click(screen.getByTestId('admin-confirm-referral-disbursement-btn'));
    expect(onConfirm).toHaveBeenCalledWith(
      101,
      50000,
      'fee_adjustment',
      expect.any(String),
      expect.objectContaining({ invoiceCreditNote: expect.stringContaining('CR-REF-') }),
    );
  });

  it('allows redeeming bonus via Cash/UPI with Transaction UTR input and printable voucher', () => {
    const referrer: AdminFinanceDemoReferrer = {
      id: 101,
      name: 'Aditya Verma',
      smartId: 'SL-2026-081',
      referredNames: ['Pooja Sharma', 'Kunal Shah', 'Vikas Mehra'],
      bonusEarned: 150000,
      redeemed: 100000,
      balance: 50000,
      branch: 'Downtown Central',
    };
    const onConfirm = vi.fn();

    render(
      <AdminFinanceReferralsRedeemModal
        referrer={referrer}
        isOpen={true}
        onClose={vi.fn()}
        onConfirmRedeem={onConfirm}
      />,
    );

    fireEvent.click(screen.getByText(/Disburse Cash \/ UPI/i));
    const utrInput = screen.getByPlaceholderText(/412398512401/i);
    expect(utrInput).toBeDefined();
    fireEvent.change(utrInput, { target: { value: '419900228811' } });
    fireEvent.click(screen.getByTestId('admin-confirm-referral-disbursement-btn'));

    expect(onConfirm).toHaveBeenCalledWith(
      101,
      50000,
      'cash_upi',
      expect.any(String),
      expect.objectContaining({ subChannel: 'UPI Transfer', utrReference: '419900228811' }),
    );
  });

  it('renders the printable Referral Payout Voucher modal with print and details', () => {
    const mockVoucher: ReferralPayoutVoucher = {
      voucherId: 'PV-REF-2026-9041',
      referrerId: 101,
      studentName: 'Aditya Verma',
      smartId: 'SL-2026-081',
      branch: 'Downtown Central',
      amountMinor: 50000,
      mode: 'cash_upi',
      subChannel: 'UPI Transfer',
      utrReference: '419900228811',
      disbursedAt: '18 Nov 2026',
      authorizedBy: 'Smart Library Accounts',
      notes: 'Referral reward payout cleared',
    };

    render(
      <AdminFinanceReferralPayoutVoucherModal
        voucher={mockVoucher}
        isOpen={true}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('PV-REF-2026-9041')).toBeDefined();
    expect(screen.getByText('Aditya Verma')).toBeDefined();
    expect(screen.getByText('419900228811')).toBeDefined();
    expect(screen.getByTestId('admin-print-referral-voucher-btn')).toBeDefined();
  });

  it('hydrates DB voucher metadata & phone from mapper and renders zero KPI counts honestly without fake fallbacks', () => {
    const uuidMap: Record<number, string> = {};
    const mapped = mapReferrerRow(
      {
        id: 'ref-uuid-1',
        branchId: 'br-1',
        branchName: 'Central Hub',
        referrerName: 'Meera Iyer',
        referrerCode: 'SL-400',
        referrerPhone: '9876543210',
        referredMemberNames: ['Riya'],
        bonusEarnedMinor: '50000',
        redeemedMinor: '20000',
        balanceMinor: '30000',
        currency: 'USD',
        latestVoucher: {
          id: 'vch-uuid-9',
          amountMinor: '20000',
          currency: 'USD',
          mode: 'CASH_UPI',
          utrReference: 'UTR-777',
          authorizedBy: 'Admin',
          notes: 'Paid via UPI',
          issuedAt: '2026-04-12T00:00:00.000Z',
        },
      },
      0,
      undefined,
      uuidMap,
    );

    expect(mapped.currency).toBe('USD');
    expect(mapped.phone).toBe('9876543210');
    expect(mapped.latestVoucher?.voucherId).toBe('vch-uuid-9');
    expect(mapped.latestVoucher?.studentPhone).toBe('9876543210');

    render(
      <AdminFinanceReferralsKpiCards
        totalReferrals={0}
        totalBonus={0}
        topReferrer={{ name: '—', referredNames: [] }}
        timeRangeLabel="All Time"
      />,
    );
    expect(screen.queryByText('6')).toBeNull();
  });

  it('uses dynamic libraryName branding, honest manual-share notice, and honest credit-note copy in voucher modal & print HTML', () => {
    const popup = { opener: {} as Window | null } as unknown as Window;
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(popup);
    const toastSuccessSpy = vi.spyOn(toast, 'success');
    getCurrentUserMock.mockReturnValueOnce({ libraryName: 'Apex Study Hub' });

    const creditNoteVoucher: ReferralPayoutVoucher = {
      voucherId: 'PV-REF-2026-9900',
      referrerId: 202,
      studentName: 'Neha Joshi',
      smartId: 'SL-2026-202',
      studentPhone: '+919876543210',
      branch: 'North Wing',
      amountMinor: 50000,
      mode: 'fee_adjustment',
      invoiceCreditNote: 'CR-REF-2026-ABC123',
      disbursedAt: '20 Nov 2026',
      authorizedBy: 'Desk Admin',
      notes: 'Manual credit note issued',
    };

    try {
      render(
        <AdminFinanceReferralPayoutVoucherModal
          voucher={creditNoteVoucher}
          isOpen={true}
          onClose={vi.fn()}
        />,
      );

      expect(screen.getByTestId('referral-voucher-manual-share-notice')).toHaveTextContent(/manual sending/i);
      expect(screen.getByText(/Fee Credit Note \(Manual Apply\)/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /WhatsApp Voucher/i }));
      expect(openSpy).toHaveBeenCalledTimes(1);
      const waUrl = String(openSpy.mock.calls[0]?.[0] ?? '');
      const decodedText = decodeURIComponent(waUrl.split('text=')[1] ?? '');
      expect(decodedText).toContain('APEX STUDY HUB');
      expect(decodedText).toContain('Apex Study Hub');
      expect(decodedText).toContain('apply manually on next fee receipt');
      expect(decodedText).not.toMatch(/Smart Library/i);
      expect(decodedText).not.toMatch(/LibraryOS/i);
      expect(decodedText).not.toMatch(/automatically applied/i);
      expect(toastSuccessSpy).toHaveBeenCalledWith(
        expect.stringMatching(/WhatsApp draft opened/i),
        { id: 'admin-referral-voucher-wa-opened' },
      );

      const printHtml = buildReferralVoucherPrintHtml(creditNoteVoucher, 500, 'Apex Study Hub');
      expect(printHtml).toContain('Apex Study Hub');
      expect(printHtml).not.toMatch(/SMART LIBRARY/i);
      expect(printHtml).toContain('apply manually on next fee receipt');

      const neutralHtml = buildReferralVoucherPrintHtml(creditNoteVoucher, 500);
      expect(neutralHtml).toContain('Library');
      expect(neutralHtml).not.toMatch(/SMART LIBRARY/i);
    } finally {
      openSpy.mockRestore();
      toastSuccessSpy.mockRestore();
    }
  });
});
