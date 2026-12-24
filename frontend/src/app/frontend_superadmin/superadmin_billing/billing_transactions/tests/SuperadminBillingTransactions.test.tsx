import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import enMessages from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/locales/superadmin_billing_transactions_en.json';
import SuperadminBillingTransactionsLedger from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/components/SuperadminBillingTransactionsLedger';
import { fetchBillingTransactionsLedger } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.api';
import { SUPERADMIN_BILLING_SAMPLE_TRANSACTIONS } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/mocks/SuperadminBillingTransactionsFixtures';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.api', () => ({
  fetchBillingTransactionsLedger: vi.fn(async () => ({
    success: true,
    data: { items: SUPERADMIN_BILLING_SAMPLE_TRANSACTIONS },
  })),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    promise: vi.fn(),
  },
}));

function renderLedger() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingTransactionsLedger />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('SuperadminBillingTransactionsLedger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and filters transactions from live API response including status and reset', async () => {
    renderLedger();
    expect(await screen.findByText('TXN-884920')).toBeInTheDocument();
    expect(screen.getByText('City Central Library')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by transaction status'), { target: { value: 'failed' } });
    expect(await screen.findByText('TXN-884922')).toBeInTheDocument();
    expect(screen.queryByText('TXN-884920')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(await screen.findByText('TXN-884920')).toBeInTheDocument();
  });

  it('renders error alert and Retry button when API fails and recovers on retry', async () => {
    vi.mocked(fetchBillingTransactionsLedger)
      .mockResolvedValueOnce({ success: false, message: 'Ledger service unavailable', data: null, errorCode: 'ERR_LEDGER', statusCode: 503, requestId: 'req-test-1' })
      .mockResolvedValueOnce({ success: true, message: 'OK', requestId: 'req-test-2', data: { items: SUPERADMIN_BILLING_SAMPLE_TRANSACTIONS } });

    renderLedger();
    expect(await screen.findByText(/Failed to load transactions ledger\. Please retry or check your connection\./i)).toBeInTheDocument();
    expect(screen.queryByText(/Ledger service unavailable/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Retry Query/i }));
    expect(await screen.findByText('TXN-884920')).toBeInTheDocument();
  });

  it('triggers manual refresh and supports payment method and gateway filtering', async () => {
    renderLedger();
    expect(await screen.findByText('TXN-884920')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by payment method'), { target: { value: 'card' } });
    expect(await screen.findByText('TXN-884921')).toBeInTheDocument();
    expect(screen.queryByText('TXN-884920')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by payment gateway'), { target: { value: 'Stripe' } });
    expect(await screen.findByText('TXN-884921')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Refresh/i }));
    expect(vi.mocked(fetchBillingTransactionsLedger).mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('renders status-aware 403 error message with closed error tag and hides raw server message', async () => {
    vi.mocked(fetchBillingTransactionsLedger).mockResolvedValueOnce({
      success: false,
      message: 'INTERNAL_SECRET_TRACE',
      data: null,
      errorCode: 'BILLING.TRANSACTIONS_LEDGER.FORBIDDEN',
      statusCode: 403,
      requestId: 'req-test-403',
    });

    renderLedger();
    expect(
      await screen.findByText(/You do not have permission to view the transactions ledger\. \(HTTP 403 \/ BILLING\.TRANSACTIONS_LEDGER\.FORBIDDEN\)/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/INTERNAL_SECRET_TRACE/i)).toBeNull();
  });
});
