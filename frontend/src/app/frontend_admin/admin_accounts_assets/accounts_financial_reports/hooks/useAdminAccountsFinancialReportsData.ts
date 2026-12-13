// RESPONSIBILITY: Manage live financial reports loading and period aggregation for accounts_financial_reports.
// DATA FLOW: AdminAccountsFinancialReportsPage -> useAdminAccountsFinancialReportsData -> API -> backend controller.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { fetchAdminFinancialReports } from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/api/admin_accounts_financial_reports.api';
import type {
  AdminAccountingFinancialReportCategoryRow,
  AdminAccountingFinancialReportPeriod,
  AdminAccountingFinancialReportPeriodRow,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';

export function useAdminAccountsFinancialReportsData(
  period: AdminAccountingFinancialReportPeriod,
  customStartDate: string,
  customEndDate: string,
) {
  const { selectedBranchId } = useAdminBranch();
  const [liveMonthlyRows, setLiveMonthlyRows] = useState<AdminAccountingFinancialReportPeriodRow[]>([]);
  const [liveCategories, setLiveCategories] = useState<AdminAccountingFinancialReportCategoryRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadReports = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);
    try {
      const res = await fetchAdminFinancialReports({
        branchId: selectedBranchId,
        ...(period === 'custom' && customStartDate && customEndDate
          ? { startDate: customStartDate, endDate: customEndDate }
          : {}),
      });
      if (isMounted && !isMounted()) return;
      if (!res.success) {
        const msg = res.message || 'Failed to load financial reports';
        setIsError(true);
        setErrorMessage(msg);
        toast.error(msg, { id: 'admin-accounts-financial-reports-load-error' });
        return;
      }
      if (!res.data || typeof res.data !== 'object') return;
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
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load financial reports';
      setLiveMonthlyRows([]);
      setLiveCategories([]);
      setIsError(true);
      setErrorMessage(msg);
      toast.error(msg, { id: 'admin-accounts-financial-reports-load-error' });
    } finally {
      if (!isMounted || isMounted()) setIsLoading(false);
    }
  }, [customEndDate, customStartDate, period, selectedBranchId]);

  useEffect(() => {
    let active = true;
    void loadReports(() => active);
    return () => { active = false; };
  }, [loadReports]);

  const rows = useMemo(() => {
    if (period === 'monthly') return liveMonthlyRows;
    if (period === 'quarterly') {
      const groups = [
        { month: 'Oct–Dec', source: liveMonthlyRows.slice(0, 3) },
        { month: 'Jan–Mar', source: liveMonthlyRows.slice(3, 6) },
        { month: 'Apr', source: liveMonthlyRows.slice(6) },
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
        incomeMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0)),
        expenseMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0)),
      }];
    }
    return [{
      month: 'Period Total',
      incomeMinor: liveMonthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0),
      expenseMinor: liveMonthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0),
    }];
  }, [period, customStartDate, customEndDate, liveMonthlyRows]);

  return { isLoading, isError, errorMessage, refetch: () => loadReports(), rows, sourceMonthly: liveMonthlyRows, sourceCategories: liveCategories };
}
