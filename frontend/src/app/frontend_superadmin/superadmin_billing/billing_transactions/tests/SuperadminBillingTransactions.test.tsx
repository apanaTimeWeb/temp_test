import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('SuperadminBillingTransactionsLedger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and filters transactions from live API response including status and reset', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingTransactionsLedger />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('TXN-884920')).toBeInTheDocument();
    expect(screen.getByText('City Central Library')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by transaction status'), { target: { value: 'failed' } });
    expect(screen.getByText('TXN-884922')).toBeInTheDocument();
    expect(screen.queryByText('TXN-884920')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText('TXN-884920')).toBeInTheDocument();
  });

  it('renders error alert and Retry button when API fails and recovers on retry', async () => {
    vi.mocked(fetchBillingTransactionsLedger)
      .mockResolvedValueOnce({ success: false, message: 'Ledger service unavailable', data: null, errorCode: 'ERR_LEDGER', statusCode: 503, requestId: 'req-test-1' })
      .mockResolvedValueOnce({ success: true, message: 'OK', requestId: 'req-test-2', data: { items: SUPERADMIN_BILLING_SAMPLE_TRANSACTIONS } });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingTransactionsLedger />
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/Ledger service unavailable/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry Query/i }));
    expect(await screen.findByText('TXN-884920')).toBeInTheDocument();
  });

  it('triggers manual refresh and supports payment method filtering', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingTransactionsLedger />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('TXN-884920')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by payment method'), { target: { value: 'card' } });
    expect(screen.getByText('TXN-884921')).toBeInTheDocument();
    expect(screen.queryByText('TXN-884920')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Refresh/i }));
    expect(vi.mocked(fetchBillingTransactionsLedger).mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
