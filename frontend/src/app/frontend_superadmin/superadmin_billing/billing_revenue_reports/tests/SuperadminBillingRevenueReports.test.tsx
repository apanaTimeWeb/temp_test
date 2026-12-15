import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SuperadminBillingOutstandingRevenueReports from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/components/SuperadminBillingOutstandingRevenueReports';
import { SAMPLE_OVERDUE_RECORDS } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/mocks/SuperadminBillingRevenueReportsFixtures';

let mockItems = SAMPLE_OVERDUE_RECORDS.map((r) => ({ ...r }));

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api', () => ({
  fetchBillingOutstandingReports: vi.fn(async () => ({
    success: true,
    data: { items: mockItems },
  })),
  applyBillingLateFee: vi.fn(async ({ invoiceId, feeAmountInr }: { invoiceId: string; feeAmountInr: number }) => {
    mockItems = mockItems.map((item) =>
      item.invoiceId === invoiceId ? { ...item, amount: item.amount + feeAmountInr } : item,
    );
    return { success: true, data: { invoiceId, feeAmountInr } };
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

describe('SuperadminBillingOutstandingRevenueReports', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockItems = SAMPLE_OVERDUE_RECORDS.map((r) => ({ ...r }));
  });

  it('loads overdue tenant accounts from live API response and applies late fee', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingOutstandingRevenueReports />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Pinnacle Study Spaces')).toBeInTheDocument();
    expect(screen.getByText('INV-2026-0004')).toBeInTheDocument();

    const feeButtons = screen.getAllByRole('button', { name: /\+₹500 Fee/i });
    fireEvent.click(feeButtons[0]);
    expect(await screen.findByText('₹3,450')).toBeInTheDocument();
  });
});
