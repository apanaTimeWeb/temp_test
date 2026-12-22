// tests/superadmin_analytics_usage_reports.test.tsx
// Unit & component tests for Superadmin Usage Reports

import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/locales/superadmin_analytics_usage_reports_en.json';
import { SuperadminAnalyticsUsageReportsMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/components/SuperadminAnalyticsUsageReportsMain';
import { SuperadminAnalyticsUsageReportsKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/components/SuperadminAnalyticsUsageReportsKpiGrid';
import { SuperadminAnalyticsUsageReportsFilterBar } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/components/SuperadminAnalyticsUsageReportsFilterBar';
import { SuperadminAnalyticsUsageReportsCharts } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/components/SuperadminAnalyticsUsageReportsCharts';
import { SuperadminAnalyticsUsageReportsExportModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/components/SuperadminAnalyticsUsageReportsExportModal';
import { DEFAULT_USAGE_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/constants/SuperadminAnalyticsUsageReportsConstants';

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

describe('SuperadminAnalyticsUsageReports Component Tests', () => {
  it('renders all 6 usage KPI metric stat cards', () => {
    const mockKpis = {
      totalMembers: 24800,
      totalStaff: 108,
      activeBranches: 48,
      storageUsedGb: 360.7,
      storageQuotaGb: 1024,
      apiCallsCount: 1246200,
      smsConsumed: 36700,
      whatsappConsumed: 51450,
      consumptionBreakdown: [],
    };

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsUsageReportsKpiGrid kpis={mockKpis} />
      </NextIntlClientProvider>
    );

    expect(screen.getByText(/Total Members/i)).toBeDefined();
    expect(screen.getByText(/Active Staff & Operators/i)).toBeDefined();
    expect(screen.getByText(/Operating Branches/i)).toBeDefined();
    expect(screen.getByText(/Cloud Storage Used/i)).toBeDefined();
    expect(screen.getByText(/API Calls Volume/i)).toBeDefined();
    expect(screen.getByText(/SMS & WhatsApp Consumption/i)).toBeDefined();
  });

  it('renders main orchestrator with filter bar and table', async () => {
    renderWithClient(<SuperadminAnalyticsUsageReportsMain />);

    expect(screen.getByText(/Platform Usage & Consumption Reports/i)).toBeDefined();
    expect(screen.getByTestId('usage-reports-open-export-btn')).toBeDefined();
    expect(screen.getByTestId('usage-reports-filter-bar')).toBeDefined();
  });

  it('opens and closes export modal with 5 export options', async () => {
    renderWithClient(<SuperadminAnalyticsUsageReportsMain />);

    const exportBtn = screen.getByTestId('usage-reports-open-export-btn');
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(screen.getByTestId('usage-reports-export-modal')).toBeDefined();
      expect(screen.getByTestId('usage-export-excel-btn')).toBeDefined();
      expect(screen.getByTestId('usage-export-csv-btn')).toBeDefined();
      expect(screen.getByTestId('usage-export-pdf-btn')).toBeDefined();
      expect(screen.getByTestId('usage-export-print-btn')).toBeDefined();
      expect(screen.getByTestId('usage-export-download-btn')).toBeDefined();
    });
  });

  it('does not inject hardcoded mock plan options when filterOptions is undefined', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsUsageReportsFilterBar
          filters={DEFAULT_USAGE_REPORTS_FILTERS}
          searchInput=""
          onSearchChange={() => {}}
          onFilterChange={() => {}}
          onResetFilters={() => {}}
        />
      </NextIntlClientProvider>
    );
    expect(screen.queryByText('Starter Library')).toBeNull();
    expect(screen.queryByText('Multi-Branch Enterprise')).toBeNull();
  });

  it('renders explicit empty states when chart usage arrays are empty', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsUsageReportsCharts usageTrends={[]} consumptionBreakdown={[]} />
      </NextIntlClientProvider>
    );
    expect(screen.getByText(/No API or messaging ingress trajectory for the selected period/i)).toBeDefined();
    expect(screen.getByText(/No quota consumption breakdown available for the selected filters/i)).toBeDefined();
  });

  it('disables all 5 export buttons while backend export request is in flight', async () => {
    let resolveExport!: () => void;
    const pendingExport = () =>
      new Promise<void>((resolve) => {
        resolveExport = resolve;
      });

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsUsageReportsExportModal
          isOpen
          onClose={() => {}}
          records={[]}
          onExportReport={pendingExport}
        />
      </NextIntlClientProvider>
    );

    const csvBtn = screen.getByTestId('usage-export-csv-btn') as HTMLButtonElement;
    fireEvent.click(csvBtn);

    await waitFor(() => {
      expect((screen.getByTestId('usage-export-excel-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByTestId('usage-export-csv-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByTestId('usage-export-pdf-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByTestId('usage-export-print-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByTestId('usage-export-download-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByRole('button', { name: 'Close export modal' }) as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement).disabled).toBe(true);
    });

    await act(async () => {
      resolveExport();
    });
  });
});
