'use client';
// RESPONSIBILITY: AdminAccountsFinancialReportsMonthlyChart component owned by admin_accounting; responsibility folder: admin_accounts_financial_reports.

import AdminAccountsFinancialReportsChartLoadingState from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsChartLoadingState';
import type { AdminAccountsFinancialReportsMonthlyChartProps } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import {
  formatAdminAccountingCurrency,
  resolveSafeCurrency,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/AdminAccountsFinancialReportsFormatCurrency';
import type { ApexOptions } from 'apexcharts';
import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';


const AdminAccountsFinancialReportsApexChart = dynamic(() => import('react-apexcharts'), {
  ssr: false,
  loading: () => <AdminAccountsFinancialReportsChartLoadingState />,
});

/** Renders the feature-owned income/expense chart with ApexCharts and currency values stored in minor units. */
export function AdminAccountsFinancialReportsMonthlyChart({
  rows,
  period,
  currency = 'INR',
}: AdminAccountsFinancialReportsMonthlyChartProps) {
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.FINANCIAL_REPORTS');
  const safeCurrency = resolveSafeCurrency(currency);
  const periodLabel = period === 'quarterly'
    ? t('TREND_QUARTERLY')
    : period === 'yearly'
      ? t('TREND_YEARLY')
      : period === 'custom'
        ? t('TREND_CUSTOM')
        : t('TREND_MONTHLY');

  const refundsLabel = typeof t.has === 'function' && t.has('SERIES_REFUNDS') ? t('SERIES_REFUNDS') : 'Fee Refunds';
  const hasRefunds = rows.some((row) => (row.refundMinor ?? 0) > 0);
  const options: ApexOptions = {
    chart: { type: 'bar', toolbar: { show: false }, background: 'transparent', animations: { enabled: false } },
    colors: hasRefunds ? ['var(--chart-success)', 'var(--chart-danger)', 'var(--chart-warning)'] : ['var(--chart-success)', 'var(--chart-danger)'],
    plotOptions: { bar: { horizontal: false, columnWidth: '52%', borderRadius: 3 } },
    dataLabels: { enabled: false },
    stroke: { show: true, width: 1, colors: ['transparent'] },
    xaxis: { categories: rows.map((row) => row.month), labels: { style: { colors: 'var(--text-secondary)' } } },
    yaxis: { labels: { formatter: (value) => formatAdminAccountingCurrency(value, locale, safeCurrency), style: { colors: 'var(--text-secondary)' } } },
    grid: { borderColor: 'var(--chart-grid)' },
    legend: { labels: { colors: 'var(--text-secondary)' } },
    tooltip: { y: { formatter: (value) => formatAdminAccountingCurrency(value ?? 0, locale, safeCurrency) } },
    noData: { text: t('CHART_NO_DATA'), style: { color: 'var(--text-secondary)' } },
  };
  const series = [
    { name: t('SERIES_INCOME'), data: rows.map((row) => row.incomeMinor) },
    { name: t('SERIES_EXPENSE'), data: rows.map((row) => row.expenseMinor) },
    ...(hasRefunds ? [{ name: refundsLabel, data: rows.map((row) => row.refundMinor ?? 0) }] : []),
  ];

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card p-6" aria-labelledby="accounting-income-expense-chart-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="accounting-income-expense-chart-title" className="text-xs font-semibold uppercase tracking-[0.08em] text-text-secondary">{t('CHART_TITLE')}</h2>
        <span className="rounded-md bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary-text">
          {periodLabel}
        </span>
      </div>
      <div role="img" aria-label={t('CHART_ARIA')} className="min-h-64">
        <AdminAccountsFinancialReportsApexChart type="bar" options={options} series={series} height={260} width="100%" />
      </div>
      {rows.length > 0 && (
        <details className="mt-4 rounded-lg border border-border bg-surface-highlight">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between px-3 py-2 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
            <span>{t('CHART_TITLE')} — {periodLabel}</span>
            <span className="font-mono text-text-secondary">{safeCurrency}</span>
          </summary>
          <div className="overflow-x-auto border-t border-border p-3">
            <table className="w-full text-left text-xs border-collapse" aria-label={`${t('CHART_TITLE')} (${periodLabel})`}>
              <thead>
                <tr className="border-b border-border text-text-secondary uppercase tracking-wider">
                  <th scope="col" className="px-2 py-2 font-semibold">{t('REPORT_PERIOD')}</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">{t('SERIES_INCOME')}</th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">{t('SERIES_EXPENSE')}</th>
                  {hasRefunds && <th scope="col" className="px-2 py-2 text-right font-semibold">{refundsLabel}</th>}
                  <th scope="col" className="px-2 py-2 text-right font-semibold">{t('NET_PROFIT')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr key={row.month} className="text-text-primary">
                    <th scope="row" className="px-2 py-2 font-medium whitespace-nowrap">{row.month}</th>
                    <td className="px-2 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatAdminAccountingCurrency(row.incomeMinor, locale, safeCurrency)}
                    </td>
                    <td className="px-2 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatAdminAccountingCurrency(row.expenseMinor, locale, safeCurrency)}
                    </td>
                    {hasRefunds && (
                      <td className="px-2 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatAdminAccountingCurrency(row.refundMinor ?? 0, locale, safeCurrency)}
                      </td>
                    )}
                    <td className="px-2 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatAdminAccountingCurrency(row.incomeMinor - row.expenseMinor - (row.refundMinor ?? 0), locale, safeCurrency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}


export type { AdminAccountsFinancialReportsMonthlyChartProps };
