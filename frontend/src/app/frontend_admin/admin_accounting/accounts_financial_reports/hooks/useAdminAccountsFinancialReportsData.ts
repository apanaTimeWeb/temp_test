// RESPONSIBILITY: Manage live financial reports loading and period aggregation for accounts_financial_reports.
// DATA FLOW: AdminAccountsFinancialReportsPage -> useAdminAccountsFinancialReportsData -> TanStack Query -> API -> backend controller.
import { fetchAdminFinancialReports } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.api';
import {
  adminAccountsFinancialReportsQueryKeys,
  buildAccountsFinancialReportsScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.query_keys';
import type { AdminAccountingFinancialReportPeriod } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { groupFinancialMonthlyRowsByPeriod } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/groupFinancialMonthlyRowsByPeriod';
import { resolveAdminAccountsFinancialReportsErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/utils/resolveAdminAccountsFinancialReportsErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef } from 'react';

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function resolveReportDateBounds(
  period: AdminAccountingFinancialReportPeriod,
  customStartDate: string,
  customEndDate: string,
): { startDate?: string; endDate?: string } {
  if (period === 'custom') {
    return {
      ...(customStartDate ? { startDate: customStartDate } : {}),
      ...(customEndDate ? { endDate: customEndDate } : {}),
    };
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  if (period === 'monthly') {
    return { startDate: toIsoDate(new Date(y, m, 1)), endDate: toIsoDate(new Date(y, m + 1, 0)) };
  }
  if (period === 'quarterly') {
    const qStartMonth = Math.floor(m / 3) * 3;
    return { startDate: toIsoDate(new Date(y, qStartMonth, 1)), endDate: toIsoDate(new Date(y, qStartMonth + 3, 0)) };
  }
  if (period === 'yearly') {
    return { startDate: toIsoDate(new Date(y, 0, 1)), endDate: toIsoDate(new Date(y, 11, 31)) };
  }
  return {};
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

  const isCustomIncomplete = period === 'custom' && (!customStartDate || !customEndDate);

  const { startDate, endDate } = useMemo(
    () => resolveReportDateBounds(period, customStartDate, customEndDate),
    [period, customStartDate, customEndDate],
  );

  const query = useQuery({
    queryKey: adminAccountsFinancialReportsQueryKeys.report(scope, { period, startDate, endDate }),
    queryFn: () => fetchAdminFinancialReports({ branchId, ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) }),
    enabled: !isInvalidCustomRange && !isCustomIncomplete,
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
