import { AdminAccountsFinancialReportsPage } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsPage';
import financialReportsMessages from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/locales/admin_accounts_financial_reports_en.json';
import {
  ADMIN_ACCOUNTS_FINANCIAL_REPORTS_CATEGORY_FIXTURES,
  ADMIN_ACCOUNTS_FINANCIAL_REPORTS_MONTHLY_FIXTURES,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/mocks/fixtures/AdminAccountsFinancialReportsFixtures';
import { buildFinancialReportPdfBlob } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsPdfBuilder';
import { printFinancialReport } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsPrintHtml';
import {
  exportFinancialReportCsv,
  exportFinancialReportExcel,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsSpreadsheet';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/admin/admin_accounting/accounts_financial_reports',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/app/frontend_admin/lib/adminBranchContext', () => ({
  useAdminBranch: () => ({
    selectedBranchId: 'ALL',
    selectedBranch: null,
    isAllBranches: true,
    availableBranches: [
      { id: 'branch-1', name: 'Downtown Central' },
      { id: 'branch-2', name: 'Westside Hub' },
    ],
  }),
}));

vi.mock('@/lib/runtimeFeatures', () => ({
  isFrontendDemoModeEnabled: () => true,
}));

vi.mock('react-apexcharts', () => ({
  default: () => <div data-testid="mock-apexchart">Chart</div>,
}));

describe('Admin Accounts Financial Reports Controls', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Custom Date Picker button and inputs on Financial Reports page', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={financialReportsMessages}>
          <AdminAccountsFinancialReportsPage />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    const customBtn = screen.getByRole('button', { name: /Custom Range/i });
    expect(customBtn).toBeInTheDocument();

    fireEvent.click(customBtn);
    expect(customBtn).toHaveAttribute('aria-pressed', 'true');

    const startInput = screen.getByLabelText('Report start date');
    const endInput = screen.getByLabelText('Report end date');
    expect(startInput).toBeInTheDocument();
    expect(endInput).toBeInTheDocument();

    fireEvent.change(startInput, { target: { value: '2026-09-01' } });
    expect(startInput).toHaveValue('2026-09-01');

    expect(screen.getByTitle('Print A4 Financial Statement Report')).toBeInTheDocument();
    expect(screen.getByTitle('Export P&L Report as CSV')).toBeInTheDocument();
    expect(screen.getByTitle('Export P&L Report as Excel-compatible CSV')).toBeInTheDocument();
    expect(screen.getByTitle('Download Financial Audit Statement as PDF')).toBeInTheDocument();
  });

  it('builds standard %PDF-1.4 financial statement Blob', async () => {
    const blob = buildFinancialReportPdfBlob({
      period: 'monthly',
      rows: ADMIN_ACCOUNTS_FINANCIAL_REPORTS_MONTHLY_FIXTURES,
      categories: ADMIN_ACCOUNTS_FINANCIAL_REPORTS_CATEGORY_FIXTURES,
      totalIncomeMinor: 33900000,
      totalExpenseMinor: 13600000,
    });

    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(500);

    const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(blob);
    });
    const text = new TextDecoder().decode(buf);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('SMART LIBRARY FINANCIAL STATEMENT & AUDIT');
    expect(text).toContain('%%EOF');
  });

  it('exports financial report CSV and Excel files', () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    globalThis.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
    globalThis.URL.revokeObjectURL = vi.fn();

    const spec = {
      period: 'quarterly',
      rows: [{ month: 'Oct-Dec', incomeMinor: 13100000, expenseMinor: 5500000 }],
      categories: ADMIN_ACCOUNTS_FINANCIAL_REPORTS_CATEGORY_FIXTURES,
      totalIncomeMinor: 13100000,
      totalExpenseMinor: 5500000,
    };

    exportFinancialReportCsv(spec);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    exportFinancialReportExcel(spec);
    expect(clickSpy).toHaveBeenCalledTimes(2);
    const createdBlob = (URL.createObjectURL as ReturnType<typeof vi.fn>).mock.calls[1]?.[0] as Blob;
    expect(createdBlob?.type).toBe('text/csv;charset=utf-8');
  });

  it('prints A4 styled financial statement report', () => {
    const writeMock = vi.fn();
    const closeMock = vi.fn();
    const mockWindow = {
      document: {
        write: writeMock,
        close: closeMock,
      },
    };
    vi.spyOn(window, 'open').mockReturnValue(mockWindow as unknown as Window);

    printFinancialReport({
      period: 'yearly',
      rows: [{ month: 'Period Total', incomeMinor: 33900000, expenseMinor: 13600000 }],
      categories: ADMIN_ACCOUNTS_FINANCIAL_REPORTS_CATEGORY_FIXTURES,
      totalIncomeMinor: 33900000,
      totalExpenseMinor: 13600000,
    });

    expect(window.open).toHaveBeenCalledWith('', '_blank', 'width=900,height=800');
    expect(writeMock).toHaveBeenCalled();
    const htmlWritten = writeMock.mock.calls[0]?.[0];
    expect(htmlWritten).toContain('Official Executive Financial Statement & P&L Audit');
    expect(htmlWritten).toContain('Chief Accounts Officer');
    expect(closeMock).toHaveBeenCalled();
  });

  it('normalizes summary totals including refunds, forwards partial custom dates, and groups YYYY-MM rows into calendar quarters', async () => {
    vi.resetModules();
    const apiFetchMock = vi.fn().mockResolvedValueOnce({
      success: true,
      message: 'ADMIN.FINANCIAL_REPORT_GENERATED',
      requestId: 'req-fin-1',
      statusCode: 200,
      data: {
        totalIncomeMinor: '150000',
        totalExpenseMinor: '40000',
        totalRefundsMinor: '10000',
        netProfitMinor: '100000',
        currency: 'INR',
        monthly: [
          { month: '2026-01', incomeMinor: '50000', expenseMinor: '10000' },
          { month: '2026-03', incomeMinor: '50000', expenseMinor: '15000' },
          { month: '2026-10', incomeMinor: '50000', expenseMinor: '15000' },
        ],
        expenseByCategory: [{ category: 'Rent', amountMinor: '40000', pct: 100 }],
      },
    });
    vi.doMock('@/lib/api', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/lib/api')>();
      return { ...actual, apiFetch: apiFetchMock };
    });

    const { fetchAdminFinancialReports } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.api'
    );
    const { groupFinancialMonthlyRowsByPeriod } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/groupFinancialMonthlyRowsByPeriod'
    );

    const res = await fetchAdminFinancialReports({ startDate: '2026-01-01' });
    const calledUrl = String(apiFetchMock.mock.calls[0]?.[0] ?? '');
    expect(calledUrl).toContain('startDate=2026-01-01');
    expect(res.summary.netProfitMinor).toBe(100000);
    expect(res.summary.totalRefundsMinor).toBe(10000);

    const quarterly = groupFinancialMonthlyRowsByPeriod(res.monthlyRows, 'quarterly', '', '', {
      octDec: 'Oct-Dec',
      janMar: 'Jan-Mar',
      apr: 'Apr',
      customWindow: 'Custom Window',
      periodTotal: 'Period total',
    });
    expect(quarterly).toEqual([
      { month: '2026 Q1', incomeMinor: 100000, expenseMinor: 25000, refundMinor: 0 },
      { month: '2026 Q4', incomeMinor: 50000, expenseMinor: 15000, refundMinor: 0 },
    ]);
    vi.doUnmock('@/lib/api');
  });

  it('wires aria-describedby on invalid custom date range, renders details table fallback, and hides INR note for non-INR currency', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const first = render(
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale="en" messages={financialReportsMessages}>
          <AdminAccountsFinancialReportsPage />
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Custom Range/i }));
    const startInput = screen.getByLabelText('Report start date');
    const endInput = screen.getByLabelText('Report end date');
    fireEvent.change(startInput, { target: { value: '2026-10-10' } });
    fireEvent.change(endInput, { target: { value: '2026-09-01' } });

    expect(startInput).toHaveAttribute('aria-invalid', 'true');
    expect(startInput).toHaveAttribute('aria-describedby', 'custom-report-range-error');
    expect(endInput).toHaveAttribute('aria-describedby', 'custom-report-range-error');
    expect(screen.getByRole('alert')).toHaveTextContent('Start date must not be after end date.');
    first.unmount();

    const { AdminAccountsFinancialReportsMonthlyChart } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsMonthlyChart'
    );
    const { container, rerender } = render(
      <NextIntlClientProvider locale="en-IN" messages={financialReportsMessages}>
        <AdminAccountsFinancialReportsMonthlyChart
          rows={[{ month: '2026-01', incomeMinor: 100000, expenseMinor: 40000 }]}
          period="monthly"
          currency="INR"
        />
      </NextIntlClientProvider>,
    );
    expect(container.querySelector('details table')).toBeTruthy();
    expect(screen.queryByText(/Indian rupees/i)).not.toBeInTheDocument();

    rerender(
      <NextIntlClientProvider locale="en-US" messages={financialReportsMessages}>
        <AdminAccountsFinancialReportsMonthlyChart
          rows={[{ month: '2026-01', incomeMinor: 100000, expenseMinor: 40000 }]}
          period="monthly"
          currency="USD"
        />
      </NextIntlClientProvider>,
    );
    expect(screen.queryByText(/Indian rupees/i)).not.toBeInTheDocument();
    expect(screen.getByText('$1,000.00')).toBeInTheDocument();
  });

  it('paginates large financial statements across multiple valid %PDF-1.4 pages without truncating rows or categories', async () => {
    const manyRows = Array.from({ length: 60 }, (_, idx) => ({
      month: `Period-${String(idx + 1).padStart(2, '0')}`,
      incomeMinor: 100000 + idx * 100,
      expenseMinor: 40000 + idx * 50,
    }));
    const manyCategories = Array.from({ length: 20 }, (_, idx) => ({
      category: `ExpenseCat-${String(idx + 1).padStart(2, '0')}`,
      amountMinor: 10000 * (idx + 1),
      pct: 5,
    }));

    const blob = buildFinancialReportPdfBlob({
      period: 'yearly',
      rows: manyRows,
      categories: manyCategories,
      totalIncomeMinor: 6177000,
      totalExpenseMinor: 2488500,
      currency: 'INR',
      locale: 'en-IN',
    });

    const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = reject;
      reader.readAsArrayBuffer(blob);
    });
    const bytes = new Uint8Array(buf);
    const text = new TextDecoder('latin1').decode(bytes);

    expect(text.startsWith('%PDF-1.4')).toBe(true);
    const countMatch = text.match(/\/Count\s+(\d+)/);
    const pageCount = Number(countMatch?.[1] ?? '0');
    expect(pageCount).toBeGreaterThanOrEqual(2);
    expect(text).toContain(`(PAGE 2)`);

    // Ensure every single monthly row and category is present with zero silent truncation.
    for (const r of manyRows) expect(text).toContain(`(${r.month})`);
    for (const c of manyCategories) expect(text).toContain(`(${c.category})`);
    expect(text).toContain('(Prepared By: Chief Accountant)');
    expect(text).toContain('%%EOF');

    // Verify exact xref byte offsets point directly to each `N 0 obj` header.
    const startXrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
    expect(startXrefMatch).toBeTruthy();
    const startXref = Number(startXrefMatch?.[1]);
    expect(text.slice(startXref, startXref + 5)).toBe('xref\n');
    const xrefLines = text.slice(startXref).split('\n').filter((line) => /^\d{10} 00000 n /.test(line));
    expect(xrefLines.length).toBe(4 + pageCount * 2);
    xrefLines.forEach((line, idx) => {
      const offset = Number(line.slice(0, 10));
      expect(text.slice(offset, offset + 12).startsWith(`${idx + 1} 0 obj\n`)).toBe(true);
    });
  });

  it('sends real calendar startDate/endDate bounds for monthly, quarterly, and yearly periods', async () => {
    vi.resetModules();
    const apiFetchMock = vi.fn().mockResolvedValue({
      success: true,
      message: 'OK',
      requestId: 'req-fin-bounds',
      statusCode: 200,
      data: {
        totalIncomeMinor: '0',
        totalExpenseMinor: '0',
        totalRefundsMinor: '0',
        netProfitMinor: '0',
        currency: 'INR',
        monthly: [],
        expenseByCategory: [],
      },
    });
    vi.doMock('@/lib/api', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@/lib/api')>();
      return { ...actual, apiFetch: apiFetchMock };
    });

    const { useAdminAccountsFinancialReportsData } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_financial_reports/hooks/useAdminAccountsFinancialReportsData'
    );
    const { renderHook, waitFor } = await import('@testing-library/react');
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const qStart = Math.floor(m / 3) * 3;
    const expected: Array<['monthly' | 'quarterly' | 'yearly', string, string]> = [
      ['monthly', fmt(new Date(y, m, 1)), fmt(new Date(y, m + 1, 0))],
      ['quarterly', fmt(new Date(y, qStart, 1)), fmt(new Date(y, qStart + 3, 0))],
      ['yearly', fmt(new Date(y, 0, 1)), fmt(new Date(y, 11, 31))],
    ];

    for (const [period, expStart, expEnd] of expected) {
      apiFetchMock.mockClear();
      const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <NextIntlClientProvider locale="en" messages={financialReportsMessages}>
            {children}
          </NextIntlClientProvider>
        </QueryClientProvider>
      );
      renderHook(() => useAdminAccountsFinancialReportsData(period, '', ''), { wrapper });
      await waitFor(() => expect(apiFetchMock).toHaveBeenCalledTimes(1));
      const calledUrl = String(apiFetchMock.mock.calls[0]?.[0] ?? '');
      expect(calledUrl).toContain(`startDate=${expStart}`);
      expect(calledUrl).toContain(`endDate=${expEnd}`);
    }
    vi.doUnmock('@/lib/api');
  });
});
