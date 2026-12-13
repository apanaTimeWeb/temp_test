// RESPONSIBILITY: Manage live financial reports loading and period aggregation for accounts_financial_reports.
// DATA FLOW: AdminAccountsFinancialReportsPage -> useAdminAccountsFinancialReportsData -> TanStack Query -> API -> backend controller.
import { fetchAdminFinancialReports } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.api';
import { adminAccountsFinancialReportsQueryKeys } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.query_keys';
import type {
  AdminAccountingFinancialReportPeriod,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export function useAdminAccountsFinancialReportsData(
  period: AdminAccountingFinancialReportPeriod,
  customStartDate: string,
  customEndDate: string,
) {
  const t = useTranslations('ADMIN_ACCOUNTING.FINANCIAL_REPORTS');
  const { selectedBranchId, selectedBranch } = useAdminBranch();
  const branchId = selectedBranchId && selectedBranchId !== 'ALL' && selectedBranchId !== 'all' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? null;
  const scope = useMemo(() => ({ libraryId, branchId: branchId ?? null }), [libraryId, branchId]);

  const query = useQuery({
    queryKey: adminAccountsFinancialReportsQueryKeys.report(scope, {
      period,
      startDate: period === 'custom' ? customStartDate : undefined,
      endDate: period === 'custom' ? customEndDate : undefined,
    }),
    queryFn: () =>
      fetchAdminFinancialReports({
        branchId,
        ...(period === 'custom' && customStartDate && customEndDate
          ? { startDate: customStartDate, endDate: customEndDate }
          : {}),
      }),
    placeholderData: keepPreviousData,
  });

  const liveMonthlyRows = useMemo(() => query.data?.monthlyRows ?? [], [query.data]);
  const liveCategories = useMemo(() => query.data?.categories ?? [], [query.data]);

  const rows = useMemo(() => {
    if (period === 'monthly') return liveMonthlyRows;
    if (period === 'quarterly') {
      const groups = [
        { month: t('PERIOD_OCT_DEC'), source: liveMonthlyRows.slice(0, 3) },
        { month: t('PERIOD_JAN_MAR'), source: liveMonthlyRows.slice(3, 6) },
        { month: t('PERIOD_APR'), source: liveMonthlyRows.slice(6) },
      ];
      return groups.map((group) => ({
        month: group.month,
        incomeMinor: group.source.reduce((sum, item) => sum + item.incomeMinor, 0),
        expenseMinor: group.source.reduce((sum, item) => sum + item.expenseMinor, 0),
      }));
    }
    if (period === 'custom') {
      const label = customStartDate && customEndDate ? `${customStartDate.slice(5)} ~ ${customEndDate.slice(5)}` : t('CUSTOM_WINDOW');
      return [{
        month: label,
        incomeMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0)),
        expenseMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0)),
      }];
    }
    return [{
      month: t('PERIOD_TOTAL'),
      incomeMinor: liveMonthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0),
      expenseMinor: liveMonthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0),
    }];
  }, [period, customStartDate, customEndDate, liveMonthlyRows, t]);

  return {
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error instanceof Error ? query.error.message : t('LOAD_FAILED'),
    refetch: () => query.refetch(),
    rows,
    sourceMonthly: liveMonthlyRows,
    sourceCategories: liveCategories,
  };
}
