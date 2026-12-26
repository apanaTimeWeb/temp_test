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
      return { month: row.month_key, incomeMinor: inc.toString(), expenseMinor: exp.toString(), refundMinor: ref.toString(), netMinor: (inc - exp - ref).toString() };
    });

    const mergedCats = new Map<string, { category: string; amt: bigint }>();
    for (const row of categoryRows) {
      const label = (row.category || 'Uncategorized').trim() || 'Uncategorized';
      const key = label.toLowerCase();
      const prev = mergedCats.get(key);
      mergedCats.set(key, { category: prev?.category ?? label, amt: (prev?.amt ?? 0n) + BigInt(row.amount_minor) });
    }
    const mergedList = Array.from(mergedCats.values());
    const pctParts = mergedList.map((entry, idx) => {
      if (totalExpense <= 0n) return { idx, floor: 0, rem: 0n };
      const scaled = entry.amt * 100n;
      return { idx, floor: Number(scaled / totalExpense), rem: scaled % totalExpense };
    });
    const pctValues = pctParts.map((p) => p.floor);
    if (totalExpense > 0n && pctParts.length > 0) {
      let leftover = 100 - pctValues.reduce((a, b) => a + b, 0);
      const ranked = [...pctParts].sort((a, b) => (b.rem > a.rem ? 1 : b.rem < a.rem ? -1 : a.idx - b.idx));
      for (let i = 0; i < ranked.length && leftover > 0; i += 1) {
        pctValues[ranked[i]!.idx] += 1;
        leftover -= 1;
      }
    }
    const expenseByCategory: AdminFinancialReportCategoryBreakdown[] = mergedList.map((entry, idx) => ({
      category: entry.category,
      amountMinor: entry.amt.toString(),
      pct: pctValues[idx] ?? 0,
    }));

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
