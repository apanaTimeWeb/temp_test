// RESPONSIBILITY: Manage live financial reports loading and period aggregation for accounts_financial_reports.
// DATA FLOW: AdminAccountsFinancialReportsPage -> useAdminAccountsFinancialReportsData -> API -> backend controller.
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { fetchAdminFinancialReports } from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/api/admin_accounts_financial_reports.api';
import {
  ADMIN_ACCOUNTS_FINANCIAL_REPORTS_CATEGORY_FIXTURES,
  ADMIN_ACCOUNTS_FINANCIAL_REPORTS_MONTHLY_FIXTURES,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/config/admin_accounts_financial_reports.demo_data';
import type {
  AdminAccountingFinancialReportCategoryRow,
  AdminAccountingFinancialReportPeriod,
  AdminAccountingFinancialReportPeriodRow,
} from '@/app/frontend_admin/admin_accounts_assets/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export function useAdminAccountsFinancialReportsData(
  period: AdminAccountingFinancialReportPeriod,
  customStartDate: string,
  customEndDate: string,
) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const { selectedBranchId } = useAdminBranch();
  const [liveMonthlyRows, setLiveMonthlyRows] = useState<AdminAccountingFinancialReportPeriodRow[]>([]);
  const [liveCategories, setLiveCategories] = useState<AdminAccountingFinancialReportCategoryRow[]>([]);

  // Effect contract: fetch live financial reports when not in demo mode; cleanup prevents stale updates.
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminFinancialReports({
      branchId: selectedBranchId,
      ...(period === 'custom' && customStartDate && customEndDate
        ? { startDate: customStartDate, endDate: customEndDate }
        : {}),
    })
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load financial reports', {
            id: 'admin-accounts-financial-reports-load-error',
          });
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
      })
      .catch((err) => {
        if (active) {
          setLiveMonthlyRows([]);
          setLiveCategories([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load financial reports', {
            id: 'admin-accounts-financial-reports-load-error',
          });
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

  return { isDemoMode, rows, sourceMonthly, sourceCategories };
}
