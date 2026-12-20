import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import enMessages from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/locales/superadmin_billing_revenue_reports_en.json';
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

function renderReports() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <QueryClientProvider client={queryClient}>
        <SuperadminBillingOutstandingRevenueReports />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('SuperadminBillingOutstandingRevenueReports', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    mockItems = SAMPLE_OVERDUE_RECORDS.map((r) => ({ ...r }));
  });

  it('requires confirmation dialog before applying late fee penalty (Rule 71)', async () => {
    renderReports();
    expect(await screen.findByText('Pinnacle Study Spaces')).toBeInTheDocument();
    expect(screen.getByText('INV-2026-0004')).toBeInTheDocument();

    const feeButtons = screen.getAllByRole('button', { name: /Fee/i });
    fireEvent.click(feeButtons[0]);

    const dialog = document.querySelector('dialog[open]') as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    const confirmBtn = dialog.querySelectorAll('button')[1];
    fireEvent.click(confirmBtn);

    expect(await screen.findByText(/3,450\.00/)).toBeInTheDocument();
  });

  it('renders error banner with Retry action when API fails and recovers on retry', async () => {
    vi.mocked(fetchBillingOutstandingReports)
      .mockResolvedValueOnce({ success: false, message: 'Database connection lost', data: null, errorCode: 'ERR_DB', statusCode: 500, requestId: 'req-test-1' })
      .mockResolvedValueOnce({ success: true, message: 'OK', requestId: 'req-test-2', data: { items: mockItems } });

    renderReports();
    expect(await screen.findByText(/Failed to load outstanding revenue report\. Please retry or check your connection\./i)).toBeInTheDocument();
    expect(screen.queryByText(/Database connection lost/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Retry Query/i }));
    expect(await screen.findByText('Pinnacle Study Spaces')).toBeInTheDocument();
  });

  it('opens WhatsApp reminder link when phone is present', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderReports();
    expect(await screen.findByText('Pinnacle Study Spaces')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /Remind/i })[0]);
    expect(openSpy).toHaveBeenCalled();
    expect(vi.mocked(toast.success)).toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it('triggers backend aging/status filters, manual refresh, and displays KPI metrics', async () => {
    vi.mocked(fetchBillingOutstandingReports).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-test-3',
      data: {
        items: mockItems,
        kpis: {
          monthlyCollectionsInr: 45000, annualRevenueInr: 420000, annualGstInr: 75600,
          overdue0To30Inr: 2950, overdue0To30Count: 1, overdue31PlusInr: 0, overdue31PlusCount: 0,
        },
      },
    });
    renderReports();
    expect(await screen.findByText(/45,000\.00/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by aging bucket'), { target: { value: '8-30d' } });
    fireEvent.change(screen.getByLabelText('Filter by collection status'), { target: { value: 'Overdue' } });
    fireEvent.click(screen.getByRole('button', { name: /Refresh/i }));
    expect(vi.mocked(fetchBillingOutstandingReports).mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});
