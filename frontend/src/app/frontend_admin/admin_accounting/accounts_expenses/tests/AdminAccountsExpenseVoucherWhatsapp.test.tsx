import { AdminAccountsExpenseVoucherModal } from '@/app/frontend_admin/admin_accounting/accounts_expenses/components/AdminAccountsExpenseVoucherModal';
import expensesMessages from '@/app/frontend_admin/admin_accounting/accounts_expenses/locales/admin_accounts_expenses_en.json';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/whatsapp-log', () => ({
  recordAdminManualWhatsappDispatch: vi.fn(),
}));

describe('AdminAccountsExpenseVoucherModal WhatsApp share', () => {
  const sampleExpense = {
    id: 'exp-1',
    branchId: '11111111-1111-4111-8111-111111111111',
    branchName: 'Main Branch',
    voucherNo: 'VCH-1001',
    category: 'Electricity',
    description: 'Monthly power bill',
    vendorName: 'BSES',
    amount: 250000,
    currency: 'INR',
    mode: 'upi',
    date: '2026-12-26',
    paidBy: 'Admin User',
    status: 'APPROVED',
  } as const;

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('logs WhatsApp dispatch when a valid vendor phone is entered and rejects short numbers', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);

    render(
      <NextIntlClientProvider locale="en" messages={expensesMessages}>
        <AdminAccountsExpenseVoucherModal
          expense={sampleExpense as never}
          isOpen={true}
          onClose={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'WhatsApp' }));
    expect(screen.getByTestId('admin-expense-voucher-wa-panel')).toBeInTheDocument();

    const phoneInput = screen.getByLabelText(/Vendor \/ Recipient Phone/i);
    fireEvent.change(phoneInput, { target: { value: '123' } });
    fireEvent.click(screen.getByTestId('admin-expense-voucher-wa-send-logged'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(recordAdminManualWhatsappDispatch).not.toHaveBeenCalled();

    fireEvent.change(phoneInput, { target: { value: '+91 98765 43210' } });
    fireEvent.click(screen.getByTestId('admin-expense-voucher-wa-send-logged'));
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('https://wa.me/919876543210?text='),
      '_blank',
      'noopener,noreferrer',
    );
    expect(recordAdminManualWhatsappDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientPhone: '919876543210',
        messageType: 'expense_voucher',
        branchId: '11111111-1111-4111-8111-111111111111',
      }),
    );

    openSpy.mockRestore();
  });

  it('opens generic WhatsApp share without logging when user chooses unlogged share', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);

    render(
      <NextIntlClientProvider locale="en" messages={expensesMessages}>
        <AdminAccountsExpenseVoucherModal
          expense={sampleExpense as never}
          isOpen={true}
          onClose={vi.fn()}
        />
      </NextIntlClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'WhatsApp' }));
    fireEvent.click(screen.getByTestId('admin-expense-voucher-wa-share-unlogged'));
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('https://wa.me/?text='),
      '_blank',
      'noopener,noreferrer',
    );
    expect(recordAdminManualWhatsappDispatch).not.toHaveBeenCalled();

    openSpy.mockRestore();
  });
});
