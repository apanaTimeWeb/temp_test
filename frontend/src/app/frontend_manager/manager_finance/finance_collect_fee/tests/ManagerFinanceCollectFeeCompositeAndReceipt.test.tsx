import '@testing-library/jest-dom/vitest';
import ManagerFinanceCollectFeePostPaymentModal from '@/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePostPaymentModal';
import messages from '@/app/frontend_manager/manager_finance/finance_collect_fee/locales/manager_finance_collect_fee_domain_en.json';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

const renderModal = (props: React.ComponentProps<typeof ManagerFinanceCollectFeePostPaymentModal>) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ManagerFinanceCollectFeePostPaymentModal {...props} />
    </NextIntlClientProvider>,
  );

describe('Module 13: Collect Fee - Composite Billing & Post-Payment Actions', () => {
  it('renders Post-Payment Action Modal with Print Thermal Receipt and Send WhatsApp Receipt buttons', () => {
    const handleClose = vi.fn();
    renderModal({
      isOpen: true,
      onClose: handleClose,
      receiptNumber: 'REC-987654',
      studentName: 'Aarav Sharma',
      smartId: 'STU-001',
      phone: '9876500001',
      totalAmount: 1800,
      paymentMode: 'upi',
      txnId: 'UPI-778899',
      billingPeriod: 'Apr 2026',
      lineItems: [
        { id: 'seat_fee', label: 'Seat Monthly Fee', amount: 1200 },
        { id: 'locker_fee', label: 'Locker Rental Fee', amount: 400 },
        { id: 'late_fine', label: 'Late Fine', amount: 200 },
      ],
    });

    expect(screen.getByText('Fee Collected Successfully!')).toBeInTheDocument();
    expect(screen.getByText('REC-987654')).toBeInTheDocument();
    expect(screen.getByText(/Aarav Sharma/)).toBeInTheDocument();
    expect(screen.getByText('Seat Monthly Fee')).toBeInTheDocument();
    expect(screen.getByText('Locker Rental Fee')).toBeInTheDocument();
    expect(screen.getByText('Late Fine')).toBeInTheDocument();
    expect(screen.getByText('₹1,800')).toBeInTheDocument();
    expect(screen.getByTestId('manager-finance-post-payment-print')).toHaveTextContent('Print Thermal Receipt');
    expect(screen.getByTestId('manager-finance-post-payment-whatsapp')).toHaveTextContent('Send WhatsApp Receipt');

    fireEvent.click(screen.getByTestId('manager-finance-post-payment-done'));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('triggers window.print and WhatsApp links on clicking action buttons', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    renderModal({
      isOpen: true,
      onClose: vi.fn(),
      receiptNumber: 'REC-112233',
      studentName: 'Neha Patel',
      smartId: 'STU-002',
      phone: '9123456789',
      totalAmount: 1200,
      paymentMode: 'cash',
    });

    fireEvent.click(screen.getByTestId('manager-finance-post-payment-print'));
    expect(printSpy).toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('manager-finance-post-payment-whatsapp'));
    expect(openSpy).toHaveBeenCalledWith(expect.stringContaining('wa.me/919123456789'), '_blank', 'noopener,noreferrer');

    printSpy.mockRestore();
    openSpy.mockRestore();
  });
});
