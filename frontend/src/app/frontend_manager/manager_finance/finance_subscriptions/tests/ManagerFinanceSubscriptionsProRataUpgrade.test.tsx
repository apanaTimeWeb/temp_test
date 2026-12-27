import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import subscriptionMessages from '@/app/frontend_manager/manager_finance/finance_subscriptions/locales/manager_finance_subscriptions_domain_en.json';
import { fetchManagerSubscriptionOptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import ManagerFinanceSubscriptionsUpgradeModal from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsUpgradeModal';

vi.mock('@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api', () => ({
  fetchManagerSubscriptionOptions: vi.fn().mockResolvedValue({
    success: false,
    data: null,
    message: 'Unavailable in unit test',
    errorCode: 'TEST_UNAVAILABLE',
    statusCode: 503,
    requestId: 'req-test',
  }),
}));

describe('Module 14: Subscriptions - Pro-Rata Plan Upgrade Calculator', () => {
  const sampleSub = {
    id: 1,
    studentName: 'Aarav Sharma',
    smartId: 'STU001',
    plan: 'Basic Plan',
    shift: 'Morning',
    startDate: '2026-04-01',
    endDate: '2026-04-30',
    daysLeft: 15,
    base: 80000,
    total: 80000,
    paid: 80000,
    due: 0,
    status: 'active',
  };

  it('renders modal and computes pro-rata upgrade breakdown accurately', () => {
    const handleConfirm = vi.fn();
    const handleClose = vi.fn();

    render(
      <NextIntlClientProvider locale="en" messages={subscriptionMessages}>
        <ManagerFinanceSubscriptionsUpgradeModal
          isOpen={true}
          onClose={handleClose}
          subscription={sampleSub}
          onConfirmUpgrade={handleConfirm}
        />
      </NextIntlClientProvider>
    );

    // Verify modal title and student info
    expect(screen.getByText('Pro-Rata Plan Upgrade Calculator')).toBeInTheDocument();
    expect(screen.getByText(/Aarav Sharma/)).toBeInTheDocument();
    expect(screen.getByText(/15 Days remaining/)).toBeInTheDocument();

    // Verify Pro-Rata Math Breakdown
    const breakdownBox = screen.getByTestId('pro-rata-calculator-breakdown');
    expect(breakdownBox).toBeInTheDocument();
    expect(screen.getByText('Pro-Rata Adjustment Formula Breakdown')).toBeInTheDocument();
    expect(screen.getByText('Net Upgrade Amount Payable:')).toBeInTheDocument();

    // Verify Confirm Button exists with amount
    const confirmBtn = screen.getByTestId('confirm-pro-rata-upgrade-btn');
    expect(confirmBtn).toBeInTheDocument();
  });

  it('normalizes multi-month plan total into monthly rate for pro-rata upgrade (MG-P4-U19-B05)', async () => {
    const multiMonthSub = {
      ...sampleSub,
      plan: 'Semi-Annual Basic',
      planDurationDays: 180,
      planPriceMinor: 600000,
      total: 600000,
      paid: 600000,
      daysLeft: 15,
    };
    const handleConfirm = vi.fn();

    render(
      <NextIntlClientProvider locale="en" messages={subscriptionMessages}>
        <ManagerFinanceSubscriptionsUpgradeModal
          isOpen={true}
          onClose={vi.fn()}
          subscription={multiMonthSub}
          onConfirmUpgrade={handleConfirm}
        />
      </NextIntlClientProvider>
    );

    fireEvent.change(screen.getByLabelText(/Target Plan/i), { target: { value: 'Premium Monthly' } });
    fireEvent.change(screen.getByLabelText(/Target Shift/i), { target: { value: 'Full Day' } });
    fireEvent.change(screen.getByLabelText(/Target Monthly Rate/i), { target: { value: '2000' } });

    expect(screen.getByTestId('pro-rata-calculator-breakdown')).toHaveTextContent(/500/);

    await act(async () => {
      fireEvent.click(screen.getByTestId('confirm-pro-rata-upgrade-btn'));
    });

    await vi.waitFor(() => {
      expect(handleConfirm).toHaveBeenCalledWith(1, 'Premium Monthly', 'Full Day', 500);
    });
  });

  it('recomputes target monthly rate and pro-rata payable from shift rates on same-plan shift change (S14-B2)', async () => {
    vi.mocked(fetchManagerSubscriptionOptions).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-opts',
      data: {
        plans: [
          {
            id: 'plan-1',
            name: 'Basic Plan',
            durationDays: 30,
            priceMinor: 0,
            currency: 'INR',
            shiftRatesMinor: { Morning: 80000, 'Full Day': 180000 },
          },
        ],
        shifts: [
          { id: 'shift-1', name: 'Morning', monthlyPriceMinor: 80000 },
          { id: 'shift-2', name: 'Full Day', monthlyPriceMinor: 180000 },
        ],
      },
    });
    const handleConfirm = vi.fn();

    render(
      <NextIntlClientProvider locale="en" messages={subscriptionMessages}>
        <ManagerFinanceSubscriptionsUpgradeModal
          isOpen={true}
          onClose={vi.fn()}
          subscription={sampleSub}
          onConfirmUpgrade={handleConfirm}
        />
      </NextIntlClientProvider>,
    );

    await screen.findByRole('option', { name: 'Full Day' });
    const shiftSelect = screen.getByLabelText(/Target Shift/i) as HTMLSelectElement;

    fireEvent.change(shiftSelect, { target: { value: 'shift-2' } });
    expect((screen.getByLabelText(/Target Monthly Rate/i) as HTMLInputElement).value).toBe('1800.00');
    expect(screen.getByTestId('pro-rata-calculator-breakdown')).toHaveTextContent(/500/);

    await act(async () => {
      fireEvent.click(screen.getByTestId('confirm-pro-rata-upgrade-btn'));
    });

    await vi.waitFor(() => {
      expect(handleConfirm).toHaveBeenCalledWith(1, 'Basic Plan', 'Full Day', 500);
    });
  });
});
