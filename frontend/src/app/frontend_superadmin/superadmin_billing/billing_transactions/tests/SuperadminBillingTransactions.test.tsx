import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SuperadminBillingTransactionsLedger from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/components/SuperadminBillingTransactionsLedger';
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

  it('loads and filters transactions from live API response', async () => {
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
  });
});
