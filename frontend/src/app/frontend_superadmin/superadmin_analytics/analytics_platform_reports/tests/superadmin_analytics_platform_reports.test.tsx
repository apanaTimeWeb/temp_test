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
import { formatPlatformReportNumber, formatPlatformReportPercent, generatePlatformReportCsv } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsFormatters';
import { SuperadminAnalyticsPlatformReportsTable } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsTable';
import { SuperadminAnalyticsPlatformReportsExportModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/components/SuperadminAnalyticsPlatformReportsExportModal';
import { readPlatformReportsCacheScope } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsScope';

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

  it('renders FilterBar controls with explicit id and name attributes', () => {
    const { container } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsPlatformReportsFilterBar
          filters={DEFAULT_PLATFORM_REPORTS_FILTERS}
          searchInput=""
          onSearchChange={() => {}}
          onFilterChange={() => {}}
          onResetFilters={() => {}}
        />
      </NextIntlClientProvider>,
    );
    for (const [id, name] of [
      ['platform-reports-search', 'searchQuery'],
      ['platform-reports-date-range', 'dateRange'],
      ['platform-reports-plan', 'plan'],
      ['platform-reports-status', 'status'],
      ['platform-reports-payment-status', 'paymentStatus'],
    ]) {
      const el = container.querySelector(`#${id}`);
      expect(el, `missing #${id}`).not.toBeNull();
      expect(el?.getAttribute('name')).toBe(name);
    }
  });

  it('renders table aria-sort, mobile card-stack, and localized status/payment badges', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsPlatformReportsTable
          records={[{
            id: 'lib-1', libraryName: 'Nalanda Study Hub', libraryCode: 'LIB-101', branchCount: 2,
            city: 'Patna', state: 'Bihar', adminName: '', adminEmail: 'qa@example.com',
            plan: 'Unassigned', status: 'SUSPENDED', paymentStatus: 'OVERDUE',
            createdDate: '2026-12-11', lastActiveDate: '2026-12-20',
          }]}
          totalCount={1}
          currentPage={1}
          pageSize={10}
          sortBy="libraryName"
          sortOrder="asc"
          onSortChange={() => {}}
          onSelectRecord={() => {}}
          onResetFilters={() => {}}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('platform-reports-mobile-cards')).toBeDefined();
    expect(screen.getAllByText('Suspended').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Overdue').length).toBeGreaterThanOrEqual(2);
    const libHeader = screen.getByRole('button', { name: 'Sort by Library Name' }).closest('th');
    expect(libHeader?.getAttribute('aria-sort')).toBe('ascending');
  });

  it('shows honest >100 export cap notice in ExportModal and uses user_superadmin scope', () => {
    window.localStorage.setItem('user_superadmin', JSON.stringify({
      role: 'SUPERADMIN', userId: 'u-1', tenantId: 't-1', branchId: 'b-1', sessionId: 's-1',
    }));
    expect(readPlatformReportsCacheScope()).toBe('SUPERADMIN:analytics_platform_reports:t-1:b-1:u-1:s-1');
    window.localStorage.removeItem('user_superadmin');

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsPlatformReportsExportModal
          isOpen
          onClose={() => {}}
          records={[]}
          totalCount={245}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('Target dataset: 245 filtered library accounts')).toBeDefined();
    expect(screen.getByText('Exports include the first 100 of 245 matching records per request.')).toBeDefined();

    const csv = generatePlatformReportCsv([{
      id: '1', libraryName: '=SUM(1,2)', libraryCode: 'L1', branchCount: 1, city: 'Delhi', state: 'DL',
      adminName: 'A', adminEmail: 'a@b.com', plan: 'Pro', status: 'ACTIVE', paymentStatus: 'PAID',
      createdDate: '2026-01-01', lastActiveDate: '2026-01-02',
    }]);
    expect(csv).toContain(`"'=SUM(1,2)"`);
  });
});
