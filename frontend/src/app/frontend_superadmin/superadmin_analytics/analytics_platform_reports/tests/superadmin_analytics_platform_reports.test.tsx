// tests/superadmin_analytics_platform_reports.test.tsx
// Unit & component tests for Superadmin Platform Reports

import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/locales/superadmin_analytics_platform_reports_en.json';
import { SuperadminAnalyticsPlatformReportsMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsMain';
import { SuperadminAnalyticsPlatformReportsKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsKpiGrid';
import { SuperadminAnalyticsPlatformReportsFilterBar } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsFilterBar';
import { DEFAULT_PLATFORM_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/constants/SuperadminAnalyticsPlatformReportsConstants';
import { formatPlatformReportNumber, formatPlatformReportPercent } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsFormatters';

describe('SuperadminAnalyticsPlatformReports', () => {
  it('formats numeric values and percentages accurately', () => {
    expect(formatPlatformReportNumber(1248)).toBe('1,248');
    expect(formatPlatformReportPercent(14.2)).toBe('+14.2%');
    expect(formatPlatformReportPercent(-2.5)).toBe('-2.5%');
  });

  it('renders all 6 KPI cards with correct metric headings', () => {
    const kpis = {
      totalLibraries: 1248,
      totalBranches: 3890,
      activeAccounts: 1180,
      activeAccountsRate: 94.5,
      growthRate: 14.2,
      accountCreations: 84,
      accountCancellations: 12,
      churnRate: 0.96,
    };

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsPlatformReportsKpiGrid kpis={kpis} />
      </NextIntlClientProvider>
    );
    expect(screen.getByText('Total Libraries')).toBeDefined();
    expect(screen.getByText('Total Branches')).toBeDefined();
    expect(screen.getByText('Active Accounts')).toBeDefined();
    expect(screen.getByText('Platform Growth')).toBeDefined();
    expect(screen.getByText('New Account Creation')).toBeDefined();
    expect(screen.getByText('Account Cancellation')).toBeDefined();
  });

  it('renders main orchestrator with filter selectors and table', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <QueryClientProvider client={queryClient}>
          <SuperadminAnalyticsPlatformReportsMain />
        </QueryClientProvider>
      </NextIntlClientProvider>
    );

    expect(screen.getByText('Platform Reports & Growth Metrics')).toBeDefined();
    expect(screen.getByPlaceholderText(/Search by library name/i)).toBeDefined();
  });

  it('does not inject hardcoded mock plans before filterOptions load', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsPlatformReportsFilterBar
          filters={DEFAULT_PLATFORM_REPORTS_FILTERS}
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

  it('opens export modal with all 5 export actions and enforces 100-char search limit', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <QueryClientProvider client={queryClient}>
          <SuperadminAnalyticsPlatformReportsMain />
        </QueryClientProvider>
      </NextIntlClientProvider>
    );

    const searchInput = screen.getByLabelText('Search platform records') as HTMLInputElement;
    expect(searchInput.maxLength).toBe(100);

    fireEvent.click(screen.getByTestId('platform-reports-open-export-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('platform-reports-export-modal')).toBeDefined();
      expect(screen.getByTestId('platform-export-excel-btn')).toBeDefined();
      expect(screen.getByTestId('platform-export-csv-btn')).toBeDefined();
      expect(screen.getByTestId('platform-export-pdf-btn')).toBeDefined();
      expect(screen.getByTestId('platform-export-print-btn')).toBeDefined();
      expect(screen.getByTestId('platform-export-download-btn')).toBeDefined();
    });
  });
});
