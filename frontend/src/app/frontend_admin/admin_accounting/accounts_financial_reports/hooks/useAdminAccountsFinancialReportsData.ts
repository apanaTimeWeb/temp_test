// RESPONSIBILITY: Manage live financial reports loading and period aggregation for accounts_financial_reports.
// DATA FLOW: AdminAccountsFinancialReportsPage -> useAdminAccountsFinancialReportsData -> TanStack Query -> API -> backend controller.
import { fetchAdminFinancialReports } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.api';
import {
  adminAccountsFinancialReportsQueryKeys,
  buildAccountsFinancialReportsScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.query_keys';
import type {
  AdminAccountingFinancialReportPeriod,
  AdminAccountingFinancialReportPeriodRow,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { resolveAdminAccountsFinancialReportsErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/resolveAdminAccountsFinancialReportsErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef } from 'react';

export function groupFinancialMonthlyRowsByPeriod(
  liveMonthlyRows: readonly AdminAccountingFinancialReportPeriodRow[],
  period: AdminAccountingFinancialReportPeriod,
  customStartDate: string,
  customEndDate: string,
  labels: { octDec: string; janMar: string; apr: string; customWindow: string; periodTotal: string },
): AdminAccountingFinancialReportPeriodRow[] {
  if (period === 'monthly') return [...liveMonthlyRows];
  if (period === 'quarterly') {
    const hasIsoMonths = liveMonthlyRows.some((item) => /^\d{4}-\d{2}/.test(item.month));
    if (hasIsoMonths) {
      const quarterBuckets = new Map<string, AdminAccountingFinancialReportPeriodRow>();
      for (const item of liveMonthlyRows) {
        const match = /^(\d{4})-(\d{2})/.exec(item.month);
        const key = match
          ? `${match[1]} Q${Math.floor((Number(match[2]) - 1) / 3) + 1}`
          : item.month || labels.periodTotal;
        const current = quarterBuckets.get(key) ?? { month: key, incomeMinor: 0, expenseMinor: 0 };
        current.incomeMinor += item.incomeMinor;
        current.expenseMinor += item.expenseMinor;
        quarterBuckets.set(key, current);
      }
      return Array.from(quarterBuckets.values());
    }
    const groups = [
      { month: labels.octDec, source: liveMonthlyRows.slice(0, 3) },
      { month: labels.janMar, source: liveMonthlyRows.slice(3, 6) },
      { month: labels.apr, source: liveMonthlyRows.slice(6) },
    ];
    return groups.map((group) => ({
      month: group.month,
      incomeMinor: group.source.reduce((sum, item) => sum + item.incomeMinor, 0),
      expenseMinor: group.source.reduce((sum, item) => sum + item.expenseMinor, 0),
    }));
  }
  if (period === 'custom') {
    const label = customStartDate && customEndDate ? `${customStartDate.slice(5)} ~ ${customEndDate.slice(5)}` : labels.customWindow;
    return [{
      month: label,
      incomeMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0)),
      expenseMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0)),
    }];
  }
  return [{
    month: labels.periodTotal,
    incomeMinor: liveMonthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0),
    expenseMinor: liveMonthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0),
  }];
}

export function useAdminAccountsFinancialReportsData(
  period: AdminAccountingFinancialReportPeriod,
  customStartDate: string,
  customEndDate: string,
) {
  const t = useTranslations('ADMIN_ACCOUNTING.FINANCIAL_REPORTS');
  const { selectedBranchId, selectedBranch } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const branchId = selectedBranchId && selectedBranchId !== 'ALL' && selectedBranchId !== 'all' ? selectedBranchId : undefined;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUser?.libraryId ?? null;
  const userId = currentUser?.userId ?? null;
  const role = currentUser?.role ?? 'admin';
  const scope = useMemo(() => ({ role, libraryId, branchId: branchId ?? null, userId }), [role, libraryId, branchId, userId]);
  const scopeKey = buildAccountsFinancialReportsScopeKey(scope);
  const prevScopeRef = useRef(scopeKey);
  const scopeChanged = prevScopeRef.current !== scopeKey;
  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);

  const isInvalidCustomRange = Boolean(
    period === 'custom' && customStartDate && customEndDate && customStartDate > customEndDate,
  );

  const query = useQuery({
    queryKey: adminAccountsFinancialReportsQueryKeys.report(scope, {
      period,
      startDate: period === 'custom' ? customStartDate : undefined,
      endDate: period === 'custom' ? customEndDate : undefined,
    }),
    queryFn: () =>
      fetchAdminFinancialReports({
        branchId,
        ...(period === 'custom' && customStartDate ? { startDate: customStartDate } : {}),
        ...(period === 'custom' && customEndDate ? { endDate: customEndDate } : {}),
      }),
    enabled: !isInvalidCustomRange,
    placeholderData: (previousData) => (scopeChanged ? undefined : previousData),
  });

  const liveMonthlyRows = useMemo(() => query.data?.monthlyRows ?? [], [query.data]);
  const liveCategories = useMemo(() => query.data?.categories ?? [], [query.data]);
  const summary = query.data?.summary;

  const rows = useMemo(
    () =>
      groupFinancialMonthlyRowsByPeriod(liveMonthlyRows, period, customStartDate, customEndDate, {
        octDec: t('PERIOD_OCT_DEC'),
        janMar: t('PERIOD_JAN_MAR'),
        apr: t('PERIOD_APR'),
        customWindow: t('CUSTOM_WINDOW'),
        periodTotal: t('PERIOD_TOTAL'),
      }),
    [period, customStartDate, customEndDate, liveMonthlyRows, t],
  );

  const errorMessage = isInvalidCustomRange
    ? t('DATE_ORDER_ERROR')
    : query.isError
      ? resolveAdminAccountsFinancialReportsErrorMessage(query.error, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('LOAD_FAILED'),
        })
      : '';

  return {
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: isInvalidCustomRange || query.isError,
    isInvalidCustomRange,
    errorMessage,
    refetch: () => query.refetch(),
    rows,
    sourceMonthly: liveMonthlyRows,
    sourceCategories: liveCategories,
    summary,
  };
}
