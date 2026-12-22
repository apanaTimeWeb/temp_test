// tests/superadmin_analytics_security_reports.test.tsx
// Unit & component tests for Superadmin Security Reports

import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/locales/superadmin_analytics_security_reports_en.json';
import { SuperadminAnalyticsSecurityReportsMain } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsMain';
import { SuperadminAnalyticsSecurityReportsKpiGrid } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsKpiGrid';
import { SuperadminAnalyticsSecurityReportsFilterBar } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsFilterBar';
import { SuperadminAnalyticsSecurityReportsCharts } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsCharts';
import { SuperadminAnalyticsSecurityReportsExportModal } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/components/SuperadminAnalyticsSecurityReportsExportModal';
import { DEFAULT_SECURITY_REPORTS_FILTERS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/constants/SuperadminAnalyticsSecurityReportsConstants';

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

describe('SuperadminAnalyticsSecurityReports Component Tests', () => {
  it('renders all 6 security KPI metric stat cards', () => {
    const mockKpis = {
      totalLogins: 94820,
      failedLogins: 1420,
      lockedAccounts: 38,
      permissionChanges: 247,
      dataExports: 189,
      suspiciousActivities: 14,
      threatDistribution: [],
    };

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsSecurityReportsKpiGrid kpis={mockKpis} />
      </NextIntlClientProvider>
    );

    expect(screen.getByText(/Total Login History/i)).toBeDefined();
    expect(screen.getByText(/Failed Logins/i)).toBeDefined();
    expect(screen.getByText(/Locked Accounts/i)).toBeDefined();
    expect(screen.getByText(/Permission Changes/i)).toBeDefined();
    expect(screen.getByText(/Data Exports Triggered/i)).toBeDefined();
    expect(screen.getByText(/Suspicious Activities/i)).toBeDefined();
  });

  it('renders main orchestrator with filter bar and table', async () => {
    renderWithClient(<SuperadminAnalyticsSecurityReportsMain />);

    expect(screen.getByText(/Platform Security & Threat Audit Reports/i)).toBeDefined();
    expect(screen.getByTestId('security-reports-open-export-btn')).toBeDefined();
    expect(screen.getByTestId('security-reports-filter-bar')).toBeDefined();
  });

  it('opens and closes export modal with 5 export options', async () => {
    renderWithClient(<SuperadminAnalyticsSecurityReportsMain />);

    const exportBtn = screen.getByTestId('security-reports-open-export-btn');
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(screen.getByTestId('security-reports-export-modal')).toBeDefined();
      expect(screen.getByTestId('security-export-excel-btn')).toBeDefined();
      expect(screen.getByTestId('security-export-csv-btn')).toBeDefined();
      expect(screen.getByTestId('security-export-pdf-btn')).toBeDefined();
      expect(screen.getByTestId('security-export-print-btn')).toBeDefined();
      expect(screen.getByTestId('security-export-download-btn')).toBeDefined();
    });
  });

  it('does not inject hardcoded mock plan options when filterOptions is undefined', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsSecurityReportsFilterBar
          filters={DEFAULT_SECURITY_REPORTS_FILTERS}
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

  it('renders explicit empty states when chart telemetry arrays are empty', () => {
    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsSecurityReportsCharts auditTrends={[]} threatDistribution={[]} />
      </NextIntlClientProvider>
    );
    expect(screen.getByText(/No authentication trajectory records for the selected period/i)).toBeDefined();
    expect(screen.getByText(/No threat distribution data for the selected filters/i)).toBeDefined();
  });

  it('disables all 5 export buttons while backend export request is in flight', async () => {
    let resolveExport!: () => void;
    const pendingExport = () =>
      new Promise<void>((resolve) => {
        resolveExport = resolve;
      });

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminAnalyticsSecurityReportsExportModal
          isOpen
          onClose={() => {}}
          records={[]}
          onExportReport={pendingExport}
        />
      </NextIntlClientProvider>
    );

    const csvBtn = screen.getByTestId('security-export-csv-btn') as HTMLButtonElement;
    fireEvent.click(csvBtn);

    await waitFor(() => {
      expect((screen.getByTestId('security-export-excel-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByTestId('security-export-csv-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByTestId('security-export-pdf-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByTestId('security-export-print-btn') as HTMLButtonElement).disabled).toBe(true);
      expect((screen.getByTestId('security-export-download-btn') as HTMLButtonElement).disabled).toBe(true);
    });

    await act(async () => {
      resolveExport();
    });
  });
});
