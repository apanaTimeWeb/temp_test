// tests/superadmin_analytics_billing_reports.test.tsx
// Unit & component tests for Superadmin Billing Reports

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/locales/superadmin_analytics_billing_reports_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/locales/superadmin_analytics_billing_reports_hi.json';
import { SuperadminAnalyticsBillingReportsMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsMain';
import { SuperadminAnalyticsBillingReportsKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsKpiGrid';
import { SuperadminAnalyticsBillingReportsFilterBar } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsFilterBar';
import { SuperadminAnalyticsBillingReportsTable } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsTable';
import { SuperadminAnalyticsBillingReportsExportModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/components/SuperadminAnalyticsBillingReportsExportModal';
import { formatBillingCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFormatters';
import { DEFAULT_BILLING_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/constants/SuperadminAnalyticsBillingReportsConstants';

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}

describe('SuperadminAnalyticsBillingReports Component Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all 6 financial KPI metric stat cards', () => {
    const mockKpis = {
      totalRevenueMinor: 145000000,
      mrrMinor: 12500000,
      yrrMinor: 150000000,
      pendingInvoicesCount: 14,
      pendingAmountMinor: 4500000,
      failedPaymentsCount: 5,
      failedAmountMinor: 1250000,
      refundsCount: 3,
      refundAmountMinor: 750000,
      planWiseIncome: [
        { planName: 'Enterprise Plan', revenueMinor: 85000000, subscriberCount: 42, percentage: 58.6 },
      ],
    };

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsBillingReportsKpiGrid kpis={mockKpis} />
      </NextIntlClientProvider>
    );

    expect(screen.getByText(/Gross Platform Revenue/i)).toBeDefined();
    expect(screen.getByText(/Monthly Recurring \(MRR\)/i)).toBeDefined();
    expect(screen.getByText(/Yearly Recurring \(YRR\/ARR\)/i)).toBeDefined();
    expect(screen.getByText(/Pending Invoices/i)).toBeDefined();
    expect(screen.getByText(/Failed Payments/i)).toBeDefined();
    expect(screen.getByText(/Refunds Processed/i)).toBeDefined();
  });

  it('does not inject hardcoded plan names when filterOptions is absent', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsBillingReportsFilterBar
          filters={DEFAULT_BILLING_REPORTS_FILTERS}
          searchInput=""
          onSearchChange={() => {}}
          onFilterChange={() => {}}
          onResetFilters={() => {}}
        />
      </NextIntlClientProvider>
    );
    expect(screen.queryByText('Starter Plan')).toBeNull();
    expect(screen.queryByText('Enterprise Elite')).toBeNull();
  });

  it('renders main orchestrator with filter bar and table', async () => {
    renderWithClient(<SuperadminAnalyticsBillingReportsMain />);

    expect(screen.getByText(/Billing & Financial Reports/i)).toBeDefined();
    expect(screen.getByTestId('billing-reports-open-export-btn')).toBeDefined();
  });

  it('opens and closes export modal with 5 export options', async () => {
    renderWithClient(<SuperadminAnalyticsBillingReportsMain />);

    const exportBtn = screen.getByTestId('billing-reports-open-export-btn');
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(screen.getByTestId('billing-reports-export-modal')).toBeDefined();
      expect(screen.getByTestId('billing-export-excel-btn')).toBeDefined();
      expect(screen.getByTestId('billing-export-csv-btn')).toBeDefined();
      expect(screen.getByTestId('billing-export-pdf-btn')).toBeDefined();
      expect(screen.getByTestId('billing-export-print-btn')).toBeDefined();
      expect(screen.getByTestId('billing-export-download-btn')).toBeDefined();
    });
  });

  it('allows up to 100 chars in search input matching backend FilterDto', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsBillingReportsFilterBar
          filters={DEFAULT_BILLING_REPORTS_FILTERS}
          searchInput=""
          onSearchChange={() => {}}
          onFilterChange={() => {}}
          onResetFilters={() => {}}
        />
      </NextIntlClientProvider>
    );
    const input = screen.getByLabelText('Search billing invoices') as HTMLInputElement;
    expect(input.maxLength).toBe(100);
  });

  it('renders mobile card stack, aria-sort, and localized status/cycle labels in HI and EN', () => {
    const sample = [{
      id: 'inv-1', invoiceNumber: 'INV-2026-0001', libraryName: 'Central Lib', branchName: 'HQ',
      planName: 'Growth', billingCycle: 'YEARLY' as const, amountMinor: 1770000, taxMinor: 270000,
      paymentStatus: 'PENDING' as const, paymentMethod: 'UPI', transactionId: 'TXN-1',
      invoiceDate: '2026-12-11', dueDate: '2026-12-26', paidAt: null,
    }];
    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <SuperadminAnalyticsBillingReportsTable
          records={sample}
          onSelectRecord={() => {}}
          sortBy="invoiceDate"
          sortOrder="desc"
          onSortChange={() => {}}
        />
      </NextIntlClientProvider>
    );
    expect(screen.getByTestId('billing-reports-mobile-cards')).toBeDefined();
    expect(screen.getAllByText('लंबित').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/वार्षिक/).length).toBeGreaterThanOrEqual(1);
    const dateHeader = screen.getByText('चालान तिथि').closest('th');
    expect(dateHeader?.getAttribute('aria-sort')).toBe('descending');
  });

  it('displays honest 100-row export cap warning when totalCount > 100', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsBillingReportsExportModal
          isOpen
          onClose={() => {}}
          records={[]}
          totalCount={245}
        />
      </NextIntlClientProvider>
    );
    expect(screen.getByTestId('billing-export-cap-notice').textContent).toContain('245');
    expect(screen.getByTestId('billing-export-cap-notice').textContent).toContain('100');
  });

  it('guards formatBillingCurrency against invalid currency codes without throwing', () => {
    expect(() => formatBillingCurrency(150000, 'BAD_CODE', 'en-IN')).not.toThrow();
    expect(formatBillingCurrency(150000, 'BAD_CODE', 'en-IN')).toContain('1,500');
  });
});
