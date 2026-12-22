// RESPONSIBILITY: Typed SQL-row-to-domain mapper for financial P&L reports (Rule 89, Rule 73).
// FLOW: AdminAccountingFinancialReportsRepository -> AdminAccountingFinancialReportsMapper -> AdminAccountingFinancialReportDomain

import { ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_CURRENCY } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-constants/admin-accounting-financial-reports.constants.js';

import type {
  AdminAccountingFinancialReportDomain,
  AdminFinancialReportCategoryBreakdown,
  AdminFinancialReportMonthlyPoint,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-domain/admin-accounting-financial-reports.domain.js';
import type {
  FinancialReportCategoryRow,
  FinancialReportMonthlyRow,
  FinancialReportSummaryRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-types/admin-accounting-financial-reports.types.js';

export class AdminAccountingFinancialReportsMapper {
  /** Maps aggregated SQL rows into the pure BigInt-exact P&L domain model. */
  static toDomain(
    meta: { libraryId: string; branchId?: string; startDate?: string; endDate?: string },
    summary: FinancialReportSummaryRow | undefined,
    monthlyRows: readonly FinancialReportMonthlyRow[],
    categoryRows: readonly FinancialReportCategoryRow[],
  ): AdminAccountingFinancialReportDomain {
    const totalIncome = BigInt(summary?.total_income_minor ?? '0');
    const totalExpense = BigInt(summary?.total_expense_minor ?? '0');
    const totalRefunds = BigInt(summary?.total_refunds_minor ?? '0');
    const netProfit = totalIncome - totalExpense - totalRefunds;

    const monthly: AdminFinancialReportMonthlyPoint[] = monthlyRows.map((row) => {
      const inc = BigInt(row.income_minor);
      const exp = BigInt(row.expense_minor);
      const ref = BigInt(row.refund_minor ?? '0');
      return { month: row.month_key, incomeMinor: inc.toString(), expenseMinor: exp.toString(), netMinor: (inc - exp - ref).toString() };
    });

    const expenseByCategory: AdminFinancialReportCategoryBreakdown[] = categoryRows.map((row) => {
      const amt = BigInt(row.amount_minor);
      const pct = totalExpense > 0n ? Number((amt * 100n) / totalExpense) : 0;
      return { category: row.category, amountMinor: amt.toString(), pct };
    });

    return {
      libraryId: meta.libraryId,
      branchId: meta.branchId ?? null,
      startDate: meta.startDate ?? null,
      endDate: meta.endDate ?? null,
      totalIncomeMinor: totalIncome.toString(),
      totalExpenseMinor: totalExpense.toString(),
      totalRefundsMinor: totalRefunds.toString(),
      netProfitMinor: netProfit.toString(),
      currency: summary?.currency ?? ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_CURRENCY,
      monthly,
      expenseByCategory,
    };
  }
}
