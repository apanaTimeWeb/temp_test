export interface FinancialReportRowSpec {
  month: string;
  incomeMinor: number;
  expenseMinor: number;
  refundMinor?: number;
}

export interface FinancialReportCategorySpec {
  category: string;
  amountMinor: number;
  pct: number;
}

export interface FinancialReportExportSpec {
  period: string;
  rows: readonly FinancialReportRowSpec[];
  categories: readonly FinancialReportCategorySpec[];
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  totalRefundsMinor?: number;
  customStartDate?: string;
  customEndDate?: string;
  currency?: string;
  locale?: string;
}
