// RESPONSIBILITY: Isolated SQL row interfaces for accounting-financial-reports (Rule 4).
// FLOW: repository | mapper -> admin-accounting-financial-reports.types.ts

export interface FinancialReportSummaryRow {
  readonly total_income_minor: string | null;
  readonly total_expense_minor: string | null;
  readonly total_refunds_minor: string | null;
  readonly currency?: string | null;
}

export interface FinancialReportMonthlyRow {
  readonly month_key: string;
  readonly income_minor: string;
  readonly expense_minor: string;
  readonly refund_minor?: string;
}

export interface FinancialReportCategoryRow {
  readonly category: string;
  readonly amount_minor: string;
}
