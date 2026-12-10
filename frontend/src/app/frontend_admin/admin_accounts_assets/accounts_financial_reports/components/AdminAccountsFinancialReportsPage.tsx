'use client';
// RESPONSIBILITY: AdminAccountsFinancialReportsPage component owned by admin_accounting; responsibility folder: admin_accounting_components_views.

import { AdminAccountsFinancialReportsDashboard } from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/components/AdminAccountsFinancialReportsDashboard';
import {
  ADMIN_ACCOUNTS_FINANCIAL_REPORTS_CATEGORY_FIXTURES,
  ADMIN_ACCOUNTS_FINANCIAL_REPORTS_MONTHLY_FIXTURES,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/config/admin_accounts_financial_reports.demo_data';
import type {
  AdminAccountingFinancialReportCategoryRow,
  AdminAccountingFinancialReportPeriod,
  AdminAccountingFinancialReportPeriodRow,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import {
  downloadFinancialReportPdf,
  exportFinancialReportCsv,
  exportFinancialReportExcel,
  printFinancialReport,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/utils/AdminAccountsFinancialReportsExporter';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { apiFetch } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { BarChart3, Calendar, Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export function AdminAccountsFinancialReportsPage() {
  const t = useTranslations('ADMIN_ACCOUNTING.FINANCIAL_REPORTS');
  const [period, setPeriod] = useState<AdminAccountingFinancialReportPeriod>('monthly');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const isDemoMode = isFrontendDemoModeEnabled();
  const { selectedBranchId } = useAdminBranch();
  const [liveMonthlyRows, setLiveMonthlyRows] = useState<AdminAccountingFinancialReportPeriodRow[]>([]);
  const [liveCategories, setLiveCategories] = useState<AdminAccountingFinancialReportCategoryRow[]>([]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    const qs = new URLSearchParams();
    if (selectedBranchId && selectedBranchId !== 'all') qs.set('branchId', selectedBranchId);
    if (period === 'custom' && customStartDate && customEndDate) {
      qs.set('startDate', customStartDate);
      qs.set('endDate', customEndDate);
    }
    const url = qs.toString()
      ? `/api/v1/admin/accounting/reports/financial?${qs.toString()}`
      : '/api/v1/admin/accounting/reports/financial';
    void apiFetch<Record<string, unknown>>(url, { method: 'GET' })
      .then((res) => {
        if (!active || !res.success || !res.data || typeof res.data !== 'object') return;
        const d = res.data;
        const mRows = Array.isArray(d.monthly)
          ? (d.monthly as Array<Record<string, unknown>>).map((m) => ({
              month: String(m.month ?? ''),
              incomeMinor: Number(m.incomeMinor ?? 0),
              expenseMinor: Number(m.expenseMinor ?? 0),
            }))
          : [];
        const cRows = Array.isArray(d.expenseByCategory)
          ? (d.expenseByCategory as Array<Record<string, unknown>>).map((c) => ({
              category: String(c.category ?? 'Miscellaneous'),
              amountMinor: Number(c.amountMinor ?? 0),
              pct: Number(c.pct ?? 0),
            }))
          : [];
        setLiveMonthlyRows(mRows);
        setLiveCategories(cRows);
      })
      .catch(() => {
        if (active) {
          setLiveMonthlyRows([]);
          setLiveCategories([]);
        }
      });
    return () => {
      active = false;
    };
  }, [customEndDate, customStartDate, isDemoMode, period, selectedBranchId]);

  const sourceMonthly = isDemoMode ? ADMIN_ACCOUNTS_FINANCIAL_REPORTS_MONTHLY_FIXTURES : liveMonthlyRows;
  const sourceCategories = isDemoMode ? ADMIN_ACCOUNTS_FINANCIAL_REPORTS_CATEGORY_FIXTURES : liveCategories;

  const rows = useMemo(() => {
    if (period === 'monthly') return sourceMonthly;
    if (period === 'quarterly') {
      const groups = [
        { month: 'Oct–Dec', source: sourceMonthly.slice(0, 3) },
        { month: 'Jan–Mar', source: sourceMonthly.slice(3, 6) },
        { month: 'Apr', source: sourceMonthly.slice(6) },
      ];
      return groups.map((group) => ({
        month: group.month,
        incomeMinor: group.source.reduce((sum, item) => sum + item.incomeMinor, 0),
        expenseMinor: group.source.reduce((sum, item) => sum + item.expenseMinor, 0),
      }));
    }
    if (period === 'custom') {
      const label = customStartDate && customEndDate ? `${customStartDate.slice(5)} ~ ${customEndDate.slice(5)}` : 'Custom Window';
      return [{
        month: label,
        incomeMinor: Math.round(sourceMonthly.reduce((sum, item) => sum + item.incomeMinor, 0) * (isDemoMode ? 0.45 : 1)),
        expenseMinor: Math.round(sourceMonthly.reduce((sum, item) => sum + item.expenseMinor, 0) * (isDemoMode ? 0.45 : 1)),
      }];
    }
    return [{
      month: 'Period Total',
      incomeMinor: sourceMonthly.reduce((sum, item) => sum + item.incomeMinor, 0),
      expenseMinor: sourceMonthly.reduce((sum, item) => sum + item.expenseMinor, 0),
    }];
  }, [period, customStartDate, customEndDate, isDemoMode, sourceMonthly]);

  const totalIncomeMinor = rows.reduce((sum, row) => sum + row.incomeMinor, 0);
  const totalExpenseMinor = rows.reduce((sum, row) => sum + row.expenseMinor, 0);

  const exportSpec = useMemo(() => ({
    period,
    rows,
    categories: sourceCategories,
    totalIncomeMinor,
    totalExpenseMinor,
    customStartDate,
    customEndDate,
  }), [period, rows, sourceCategories, totalIncomeMinor, totalExpenseMinor, customStartDate, customEndDate]);

  const handleExportCsv = () => {
    exportFinancialReportCsv(exportSpec);
    toast.success('Downloaded Financial Statement as CSV', { id: 'fin-report-csv' });
  };

  const handleExportExcel = () => {
    exportFinancialReportExcel(exportSpec);
    toast.success('Downloaded Financial Statement as Excel (.xls)', { id: 'fin-report-excel' });
  };

  const handleExportPdf = () => {
    downloadFinancialReportPdf(exportSpec);
    toast.success('Downloaded Financial Statement as PDF', { id: 'fin-report-pdf' });
  };

  const handlePrint = () => {
    printFinancialReport(exportSpec);
    toast.info('Opening A4 printable financial statement', { id: 'fin-report-print' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
            <BarChart3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Executive Financial Audit</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('SUBTITLE')}</p>
        </div>

        {isDemoMode && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card p-1 shadow-card">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
                title="Print A4 Financial Statement Report"
              >
                <Printer className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
                title="Export P&L Report as CSV"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
                title="Export P&L Report as Formatted Excel (.xls)"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors"
                title="Download Financial Audit Statement as PDF"
              >
                <Download className="h-3.5 w-3.5 text-danger-text" aria-hidden="true" />
                <span>PDF</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2" aria-label={t('REPORT_PERIOD')}>
              {(['monthly', 'quarterly', 'yearly', 'custom'] as const).map((nextPeriod) => (
                <button
                  type="button"
                  aria-pressed={period === nextPeriod}
                  key={nextPeriod}
                  onClick={() => setPeriod(nextPeriod)}
                  className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    period === nextPeriod
                      ? 'border-primary bg-primary text-on-primary shadow-card'
                      : 'border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {nextPeriod === 'custom' && <Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
                  {t(`PERIOD_${nextPeriod.toUpperCase()}`)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {isDemoMode && period === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-card">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary">
            <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Custom Date Range:</span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="custom-report-start" className="sr-only">Start Date</label>
            <input
              maxLength={30}
              id="custom-report-start"
              type="date"
              aria-label="Report start date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary min-h-9"
            />
            <span className="text-xs text-text-secondary">to</span>
            <label htmlFor="custom-report-end" className="sr-only">End Date</label>
            <input
              maxLength={30}
              id="custom-report-end"
              type="date"
              aria-label="Report end date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary min-h-9"
            />
          </div>
          {(customStartDate || customEndDate) && (
            <button
              type="button"
              onClick={() => { setCustomStartDate(''); setCustomEndDate(''); }}
              className="rounded-lg border border-border px-2.5 py-1 text-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            >
              Clear
            </button>
          )}
        </div>
      )}

      <AdminAccountsFinancialReportsDashboard
        period={period}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        monthlyRows={sourceMonthly}
        categories={sourceCategories}
      />
    </div>
  );
}
export default AdminAccountsFinancialReportsPage;
