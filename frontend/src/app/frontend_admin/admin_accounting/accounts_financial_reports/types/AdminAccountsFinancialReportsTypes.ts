import type { ReactNode } from 'react';

export type AdminAccountsFinancialReportsScenario = 'ACTIVE' | 'EMPTY' | 'SERVER_500' | 'TIMEOUT' | 'UNAUTHORIZED';

export interface AdminAccountingFinancialReportPeriodRow {
  month: string;
  incomeMinor: number;
  expenseMinor: number;
  refundMinor?: number;
}

export type AdminAccountingFinancialReportPeriod = 'monthly' | 'quarterly' | 'yearly' | 'custom';

export interface AdminAccountingFinancialReportCategoryRow {
  category: string;
  amountMinor: number;
  pct: number;
}

export interface AdminAccountsFinancialReportsSummary {
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  totalRefundsMinor: number;
  netProfitMinor: number;
  currency: string;
}

export interface AdminAccountsFinancialReportsDashboardProps {
  period: AdminAccountingFinancialReportPeriod;
  customStartDate?: string;
  customEndDate?: string;
  monthlyRows?: readonly AdminAccountingFinancialReportPeriodRow[];
  categories?: readonly AdminAccountingFinancialReportCategoryRow[];
  summary?: AdminAccountsFinancialReportsSummary;
}

export interface AdminAccountsFinancialReportsKpiCardsProps {
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  totalRefundsMinor?: number;
  netProfitMinor?: number;
  period?: AdminAccountingFinancialReportPeriod;
  currency?: string;
}

export interface AdminAccountsFinancialReportsMonthlyChartProps {
  rows: readonly AdminAccountingFinancialReportPeriodRow[];
  period?: AdminAccountingFinancialReportPeriod;
  currency?: string;
}

export interface AdminAccountsFinancialReportsHarnessProps {
  children: ReactNode;
  scenario?: AdminAccountsFinancialReportsScenario;
}
