import {
  ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS,
  buildReportsScopeKey,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/api/admin_dashboard_reports.query_keys';
import AdminDashboardReportsAnalyticsPrimaryChartsGrid from '@/app/frontend_admin/admin_dashboard/dashboard_reports/components/AdminDashboardReportsAnalyticsPrimaryChartsGrid';
import { AdminDashboardReportsBranchSummaryTable } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/components/AdminDashboardReportsBranchSummaryTable';
import { AdminDashboardReportsSectionErrorBoundary } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/components/AdminDashboardReportsSectionErrorBoundary';
import enMessages from '@/app/frontend_admin/admin_dashboard/dashboard_reports/locales/admin_dashboard_reports_en.json';
import hiMessages from '@/app/frontend_admin/admin_dashboard/dashboard_reports/locales/admin_dashboard_reports_hi.json';
import type { AdminDashboardReportsAnalyticsDataset } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { resolveAdminDashboardReportsErrorMessage } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/resolveAdminDashboardReportsErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'light' }),
}));

vi.mock('next/dynamic', () => ({
  default: () => function MockChart() {
    return <div data-testid="mock-apex-chart" />;
  },
}));

vi.mock('@/lib/errorMonitoring', () => ({
  reportAdminError: vi.fn(),
}));

const tEn = (key: string) =>
  (enMessages.ADMIN_REPORTS as Record<string, string>)[key] ?? key;

function buildBranches(count: number) {
  return Array.from({ length: count }, (_, idx) => ({
    branchId: `br-${idx + 1}`,
    branch: `Branch ${idx + 1}`,
    revenueMinor: (idx + 1) * 100000,
    expenseMinor: (idx + 1) * 40000,
    students: 20 + idx,
    occupancy: Math.min(100, 40 + idx * 4),
  }));
}

function buildDataset(trendValue: string): AdminDashboardReportsAnalyticsDataset {
  return {
    currencyCode: 'INR',
    kpis: [
      {
        label: 'Total Revenue (3 Months)',
        amountMinor: 500000,
        count: null,
        trend: { value: trendValue, up: true },
        sub: 'Gross fees collected',
        valueKind: 'currency',
      },
    ],
    incomeVsExpense: { thisMonth: [], last3Months: [], thisYear: [] },
    shiftOccupancy: [],
    revenueTrend: { thisMonth: [], last3Months: [], thisYear: [] },
    studentGrowth: { thisMonth: [], last3Months: [], thisYear: [] },
    branchSummary: buildBranches(2),
  };
}

describe('Unit 2 — dashboard_reports enhancements & regressions', () => {
  it('hides empty trend pills on live KPI cards and shows non-empty trend pills', () => {
    const { container, rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminDashboardReportsAnalyticsPrimaryChartsGrid
          data={buildDataset('   ')}
          range="last3Months"
          locale="en"
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText(enMessages.ADMIN_REPORTS.KPI_TOTAL_REVENUE_LAST_THREE_MONTHS)).toBeTruthy();
    const pillsWhenEmpty = container.querySelectorAll('.rounded-full.border');
    expect(pillsWhenEmpty).toHaveLength(1);
    expect(pillsWhenEmpty[0]?.textContent).toBe(enMessages.ADMIN_REPORTS.KPI_SUB_GROSS_FEES);

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminDashboardReportsAnalyticsPrimaryChartsGrid
          data={buildDataset('12% vs last month')}
          range="last3Months"
          locale="en"
        />
      </NextIntlClientProvider>,
    );
    expect(container.querySelectorAll('.rounded-full.border')).toHaveLength(2);
    expect(screen.getByText(enMessages.ADMIN_REPORTS.KPI_TREND_REVENUE)).toBeTruthy();
  });

  it('renders native accessible progress bars, localized Hindi sort labels, and pagination controls', () => {
    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <AdminDashboardReportsBranchSummaryTable
          branches={buildBranches(12)}
          currencyCode="INR"
          locale="hi"
        />
      </NextIntlClientProvider>,
    );

    const progressBars = screen.getAllByRole('progressbar');
    expect(progressBars.length).toBeGreaterThan(0);
    expect(progressBars[0]?.getAttribute('aria-label')).toContain('उपयोग');

    const revenueHeader = screen.getByRole('button', {
      name: /राजस्व के अनुसार आरोही क्रम में क्रमबद्ध करें/,
    });
    expect(revenueHeader).toBeTruthy();
    fireEvent.click(revenueHeader);
    expect(
      screen.getByRole('button', {
        name: /राजस्व के अनुसार आरोही क्रम में क्रमबद्ध करें/,
      }),
    ).toBeTruthy();

    const nextBtn = screen.getByRole('button', {
      name: hiMessages.ADMIN_REPORTS.PAGINATION_NEXT_ARIA,
    });
    const prevBtn = screen.getByRole('button', {
      name: hiMessages.ADMIN_REPORTS.PAGINATION_PREV_ARIA,
    });
    expect(prevBtn.hasAttribute('disabled')).toBe(true);
    fireEvent.click(nextBtn);
    expect(prevBtn.hasAttribute('disabled')).toBe(false);
  });

  it('masks raw network, timeout, 5xx, and internal backend error codes', () => {
    expect(resolveAdminDashboardReportsErrorMessage(new Error('Failed to fetch'), tEn)).toBe(
      enMessages.ADMIN_REPORTS.ERRORS_NETWORK,
    );
    const abortErr = new Error('signal timed out');
    abortErr.name = 'AbortError';
    expect(resolveAdminDashboardReportsErrorMessage(abortErr, tEn)).toBe(
      enMessages.ADMIN_REPORTS.ERRORS_TIMEOUT,
    );
    expect(
      resolveAdminDashboardReportsErrorMessage(
        new ApiResponseError('DB_CONN_REFUSED: secret stack', { statusCode: 500 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_REPORTS.LOAD_FAILED);
    expect(
      resolveAdminDashboardReportsErrorMessage(
        new ApiResponseError('REPORTS_SCOPE_DENIED', { statusCode: 403 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_REPORTS.LOAD_FAILED);
    expect(
      resolveAdminDashboardReportsErrorMessage(
        new ApiResponseError('relation "admin_payments" violates foreign key constraint', { statusCode: 400 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_REPORTS.LOAD_FAILED);
    expect(
      resolveAdminDashboardReportsErrorMessage(
        new ApiResponseError('Date range is invalid.', { statusCode: 400 }),
        tEn,
      ),
    ).toBe('Date range is invalid.');
    expect(
      resolveAdminDashboardReportsErrorMessage(
        new ApiResponseError('Gateway timeout', { statusCode: 504 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_REPORTS.ERRORS_TIMEOUT);
  });

  it('isolates query keys by userId and role while preserving backward-compatible base shape', () => {
    expect(
      ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.list(
        { branchId: 'Main Branch' },
        { range: 'last3Months' },
      ),
    ).toEqual([
      'admin_dashboard_reports',
      'list',
      { libraryId: null, branchId: 'Main Branch' },
      { range: 'last3Months' },
    ]);

    const keyA = buildReportsScopeKey({
      libraryId: 'lib-1',
      branchId: 'br-1',
      userId: 'u-1',
      role: 'admin',
    });
    const keyB = buildReportsScopeKey({
      libraryId: 'lib-1',
      branchId: 'br-1',
      userId: 'u-2',
      role: 'library_owner',
    });
    expect(keyA).not.toBe(keyB);
    expect(
      ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.list(
        { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' },
        { range: 'thisMonth' },
      ),
    ).toEqual([
      'admin_dashboard_reports',
      'list',
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' },
      { range: 'thisMonth' },
    ]);
  });

  it('isolates section render crashes and recovers on Retry without hiding sibling sections', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function FlakySection() {
      if (shouldThrow) throw new Error('boom');
      return <div>Recovered section</div>;
    }

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <div>
          <AdminDashboardReportsSectionErrorBoundary sectionName="primary">
            <FlakySection />
          </AdminDashboardReportsSectionErrorBoundary>
          <div>Healthy sibling</div>
        </div>
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Healthy sibling')).toBeTruthy();

    shouldThrow = false;
    fireEvent.click(screen.getByTestId('admin_dashboard_reports-section-retry-primary'));
    expect(screen.getByText('Recovered section')).toBeTruthy();
    consoleSpy.mockRestore();
  });

  it('keeps EN and HI ADMIN_REPORTS locale key sets in 1:1 parity', () => {
    const enKeys = Object.keys(enMessages.ADMIN_REPORTS).sort();
    const hiKeys = Object.keys(hiMessages.ADMIN_REPORTS).sort();
    expect(hiKeys).toEqual(enKeys);
  });

  it('hardens CSV formula injection, builds date-stamped filenames, and requires valid currencyCode', async () => {
    const {
      buildAdminDashboardReportsAnalyticsCsv,
      buildAdminDashboardReportsCsvFilename,
    } = await import('@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsFormatters');

    expect(
      buildAdminDashboardReportsCsvFilename('Admin Reports Snapshot', new Date('2026-12-25T10:00:00Z')),
    ).toBe('admin-reports-snapshot-2026-12-25.csv');

    const csv = buildAdminDashboardReportsAnalyticsCsv(
      [],
      [
        {
          branchId: 'b1',
          branch: '\t=CMD|"/C calc"!A0',
          revenueMinor: 12345,
          expenseMinor: 2345,
          students: 10,
          occupancy: 50,
        },
      ],
      'USD',
      'en-US',
    );
    expect(csv).toContain("\"\'\t=CMD|\"\"/C calc\"\"!A0\"");
    expect(csv).toContain('"123.45","USD"');
    expect(() =>
      buildAdminDashboardReportsAnalyticsCsv(
        [],
        [{ branchId: 'b1', branch: 'Main', revenueMinor: 100, expenseMinor: 0, students: 1, occupancy: 10 }],
        '',
      ),
    ).toThrow(RangeError);
  });

  it('exports full report snapshot sections with localized labels, dynamic range filename, and pipe neutralization', async () => {
    const {
      buildAdminDashboardReportsFullCsv,
      buildAdminReportsRangeCsvFilename,
    } = await import('@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsCsvExport');

    expect(
      buildAdminReportsRangeCsvFilename('thisYear', 'Main Branch', new Date('2026-12-25T10:00:00Z')),
    ).toBe('admin-reports-thisyear-main-branch-2026-12-25.csv');

    const fullCsv = buildAdminDashboardReportsFullCsv(
      {
        ...buildDataset('12%'),
        totalRefundMinor: 5000,
        shiftOccupancy: [{ name: 'Morning', value: 80, token: 'chart-primary' }],
        incomeVsExpense: { thisMonth: [], last3Months: [], thisYear: [{ month: 'Jan', incomeMinor: 20000, expenseMinor: 5000, refundMinor: 1000 }] },
        revenueTrend: { thisMonth: [], last3Months: [], thisYear: [{ month: 'Jan', revenueMinor: 20000 }] },
        studentGrowth: { thisMonth: [], last3Months: [], thisYear: [{ month: 'Jan', joined: 15, exited: 2 }] },
      },
      [{ branchId: 'b1', branch: '|cmd', revenueMinor: 10000, expenseMinor: 2000, refundMinor: 500, students: 10, occupancy: 75 }],
      'thisYear',
      'hi',
      { sectionBranch: hiMessages.ADMIN_REPORTS.BRANCH_SUMMARY_TITLE, sectionShift: hiMessages.ADMIN_REPORTS.OCCUPANCY_TITLE },
    );

    expect(fullCsv).toContain(hiMessages.ADMIN_REPORTS.BRANCH_SUMMARY_TITLE);
    expect(fullCsv).toContain(hiMessages.ADMIN_REPORTS.OCCUPANCY_TITLE);
    expect(fullCsv).toContain('"\'|cmd"');
    expect(fullCsv).toContain('Processed Non-Deposit Refunds');
    expect(fullCsv).toContain('"50","INR"');
    expect(fullCsv).toContain('"75","INR"');
  });

  it('AD-U02-B14: formats chart x-axis month labels with Intl.DateTimeFormat for en and hi', async () => {
    const { formatAdminDashboardReportsMonthLabel } = await import(
      '@/app/frontend_admin/admin_dashboard/dashboard_reports/utils/AdminDashboardReportsDateUtils'
    );
    const enIso = formatAdminDashboardReportsMonthLabel('2026-06', 'en');
    const hiIso = formatAdminDashboardReportsMonthLabel('2026-06', 'hi');
    expect(enIso).toBeTruthy();
    expect(hiIso).toBeTruthy();
    expect(hiIso).not.toBe('2026-06');
    expect(hiIso).not.toBe(enIso);
    const hiShort = formatAdminDashboardReportsMonthLabel('Apr', 'hi');
    expect(hiShort).toBeTruthy();
    expect(hiShort).not.toBe('Apr');
    expect(formatAdminDashboardReportsMonthLabel('W1', 'en')).toBeNull();
  });
});
