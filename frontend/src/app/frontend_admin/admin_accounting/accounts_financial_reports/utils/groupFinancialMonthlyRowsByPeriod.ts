// RESPONSIBILITY: Pure period grouping helper for financial P&L monthly rows (monthly/quarterly/yearly/custom).
import type {
  AdminAccountingFinancialReportPeriod,
  AdminAccountingFinancialReportPeriodRow,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';

export interface FinancialPeriodLabels {
  octDec: string;
  janMar: string;
  apr: string;
  customWindow: string;
  periodTotal: string;
}

export function groupFinancialMonthlyRowsByPeriod(
  liveMonthlyRows: readonly AdminAccountingFinancialReportPeriodRow[],
  period: AdminAccountingFinancialReportPeriod,
  customStartDate: string,
  customEndDate: string,
  labels: FinancialPeriodLabels,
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
        const current = quarterBuckets.get(key) ?? { month: key, incomeMinor: 0, expenseMinor: 0, refundMinor: 0 };
        current.incomeMinor += item.incomeMinor;
        current.expenseMinor += item.expenseMinor;
        current.refundMinor = (current.refundMinor ?? 0) + (item.refundMinor ?? 0);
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
      refundMinor: group.source.reduce((sum, item) => sum + (item.refundMinor ?? 0), 0),
    }));
  }
  if (period === 'yearly') {
    const yearBuckets = new Map<string, AdminAccountingFinancialReportPeriodRow>();
    for (const item of liveMonthlyRows) {
      const match = /^(\d{4})/.exec(item.month);
      const key = match ? match[1] : (item.month || labels.periodTotal);
      const current = yearBuckets.get(key) ?? { month: key, incomeMinor: 0, expenseMinor: 0, refundMinor: 0 };
      current.incomeMinor += item.incomeMinor;
      current.expenseMinor += item.expenseMinor;
      current.refundMinor = (current.refundMinor ?? 0) + (item.refundMinor ?? 0);
      yearBuckets.set(key, current);
    }
    return yearBuckets.size > 0
      ? Array.from(yearBuckets.values())
      : [{ month: labels.periodTotal, incomeMinor: 0, expenseMinor: 0, refundMinor: 0 }];
  }
  if (period === 'custom') {
    const label = customStartDate && customEndDate ? `${customStartDate.slice(5)} ~ ${customEndDate.slice(5)}` : labels.customWindow;
    return [{
      month: label,
      incomeMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0)),
      expenseMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0)),
      refundMinor: Math.round(liveMonthlyRows.reduce((sum, item) => sum + (item.refundMinor ?? 0), 0)),
    }];
  }
  return [{
    month: labels.periodTotal,
    incomeMinor: liveMonthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0),
    expenseMinor: liveMonthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0),
    refundMinor: liveMonthlyRows.reduce((sum, item) => sum + (item.refundMinor ?? 0), 0),
  }];
}
