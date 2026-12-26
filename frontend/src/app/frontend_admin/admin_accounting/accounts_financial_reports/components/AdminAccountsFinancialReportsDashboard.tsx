'use client';
// RESPONSIBILITY: AdminAccountsFinancialReportsDashboard component owned by admin_accounting; responsibility folder: admin_accounts_financial_reports.

import { AdminAccountsFinancialReportsCategoryBreakdown } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsCategoryBreakdown';
import { AdminAccountsFinancialReportsKpiCards } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsKpiCards';
import { AdminAccountsFinancialReportsMonthlyChart } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/components/AdminAccountsFinancialReportsMonthlyChart';
import { groupFinancialMonthlyRowsByPeriod } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/groupFinancialMonthlyRowsByPeriod';
import type { AdminAccountsFinancialReportsDashboardProps } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';


/** Composes the three report sections while keeping each visual responsibility isolated. */
export function AdminAccountsFinancialReportsDashboard({
  period,
  customStartDate = '',
  customEndDate = '',
  monthlyRows,
  categories,
  summary,
}: AdminAccountsFinancialReportsDashboardProps) {
  const t = useTranslations('ADMIN_ACCOUNTING.FINANCIAL_REPORTS');
  const sourceMonthly = useMemo(() => monthlyRows ?? [], [monthlyRows]);
  const rows = useMemo(
    () =>
      groupFinancialMonthlyRowsByPeriod(sourceMonthly, period, customStartDate, customEndDate, {
        octDec: t('PERIOD_OCT_DEC'),
        janMar: t('PERIOD_JAN_MAR'),
        apr: t('PERIOD_APR'),
        customWindow: t('CUSTOM_WINDOW'),
        periodTotal: t('PERIOD_TOTAL'),
      }),
    [period, customStartDate, customEndDate, sourceMonthly, t],
  );

  const totalIncomeMinor = summary?.totalIncomeMinor ?? rows.reduce((sum, row) => sum + row.incomeMinor, 0);
  const totalExpenseMinor = summary?.totalExpenseMinor ?? rows.reduce((sum, row) => sum + row.expenseMinor, 0);
  const currency = summary?.currency ?? 'INR';

  return (
    <div className="space-y-6">
      <AdminAccountsFinancialReportsKpiCards
        totalIncomeMinor={totalIncomeMinor}
        totalExpenseMinor={totalExpenseMinor}
        totalRefundsMinor={summary?.totalRefundsMinor}
        netProfitMinor={summary?.netProfitMinor}
        period={period}
        currency={currency}
      />
      <AdminAccountsFinancialReportsMonthlyChart rows={rows} period={period} currency={currency} />
      <AdminAccountsFinancialReportsCategoryBreakdown categories={categories} currency={currency} />
    </div>
  );
}


export type { AdminAccountsFinancialReportsDashboardProps };
