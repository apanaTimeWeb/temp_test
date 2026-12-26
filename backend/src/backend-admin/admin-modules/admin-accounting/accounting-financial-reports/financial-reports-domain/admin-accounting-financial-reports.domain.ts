// RESPONSIBILITY: Pure domain models for financial P&L summary, monthly trends, and expense categories.
// FLOW: AdminAccountingFinancialReportsQueryController | AdminAccountingFinancialReportsRepository | AdminAccountingFinancialReportsService -> admin-accounting-financial-reports.domain.ts

export interface AdminFinancialReportMonthlyPoint {
  readonly month: string;
  readonly incomeMinor: string;
  readonly expenseMinor: string;
  readonly refundMinor?: string;
  readonly netMinor: string;
}

export interface AdminFinancialReportCategoryBreakdown {
  readonly category: string;
  readonly amountMinor: string;
  readonly pct: number;
}

export interface AdminAccountingFinancialReportDomain {
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly totalIncomeMinor: string;
  readonly totalExpenseMinor: string;
  readonly totalRefundsMinor: string;
  readonly netProfitMinor: string;
  readonly currency: string;
  readonly monthly: readonly AdminFinancialReportMonthlyPoint[];
  readonly expenseByCategory: readonly AdminFinancialReportCategoryBreakdown[];
}
