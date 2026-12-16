import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import SuperadminBillingOutstandingRevenueReports from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/components/SuperadminBillingOutstandingRevenueReports';
import { fetchBillingOutstandingReports } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/api/superadmin_billing_revenue_reports.api';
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

  it('renders error banner with Retry action when API fails and recovers on retry', async () => {
    vi.mocked(fetchBillingOutstandingReports)
      .mockResolvedValueOnce({ success: false, message: 'Database connection lost', data: null, errorCode: 'ERR_DB', statusCode: 500, requestId: 'req-test-1' })
      .mockResolvedValueOnce({ success: true, message: 'OK', requestId: 'req-test-2', data: { items: mockItems } });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingOutstandingRevenueReports />
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/Database connection lost/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry Query/i }));
    expect(await screen.findByText('Pinnacle Study Spaces')).toBeInTheDocument();
  });

  it('opens WhatsApp reminder link when phone is present', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingOutstandingRevenueReports />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Pinnacle Study Spaces')).toBeInTheDocument();
    const remindButtons = screen.getAllByRole('button', { name: /Remind/i });
    fireEvent.click(remindButtons[0]);
    expect(openSpy).toHaveBeenCalled();
    expect(vi.mocked(toast.success)).toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it('triggers manual refresh and displays KPI metrics from backend', async () => {
    vi.mocked(fetchBillingOutstandingReports).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-test-3',
      data: {
        items: mockItems,
        kpis: {
          monthlyCollectionsInr: 45000,
          annualRevenueInr: 420000,
          annualGstInr: 75600,
          overdue0To30Inr: 2950,
          overdue0To30Count: 1,
          overdue31PlusInr: 0,
          overdue31PlusCount: 0,
        },
      },
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingOutstandingRevenueReports />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('₹45,000')).toBeInTheDocument();
    const refreshBtn = screen.getByRole('button', { name: /Refresh/i });
    fireEvent.click(refreshBtn);
    expect(vi.mocked(fetchBillingOutstandingReports).mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
