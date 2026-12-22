import { ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/config/admin_accounts_financial_reports.url_config';
import type {
  AdminAccountingFinancialReportCategoryRow,
  AdminAccountingFinancialReportPeriodRow,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { z } from 'zod';

const RawMonthlyRowSchema = z.object({
  month: z.union([z.string(), z.number()]).optional(),
  incomeMinor: z.coerce.number().finite().optional(),
  expenseMinor: z.coerce.number().finite().optional(),
}).passthrough();

const RawCategoryRowSchema = z.object({
  category: z.string().optional(),
  amountMinor: z.coerce.number().finite().optional(),
  pct: z.coerce.number().finite().optional(),
}).passthrough();

const RawFinancialReportPayloadSchema = z.object({
  totalIncomeMinor: z.union([z.string(), z.number()]).optional(),
  totalExpenseMinor: z.union([z.string(), z.number()]).optional(),
  totalRefundsMinor: z.union([z.string(), z.number()]).optional(),
  netProfitMinor: z.union([z.string(), z.number()]).optional(),
  currency: z.string().optional(),
  monthly: z.array(RawMonthlyRowSchema).optional(),
  expenseByCategory: z.array(RawCategoryRowSchema).optional(),
}).passthrough();

export interface AdminFinancialReportSummary {
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  totalRefundsMinor: number;
  netProfitMinor: number;
  currency: string;
}

export interface AdminFinancialReportsNormalizedData {
  monthlyRows: AdminAccountingFinancialReportPeriodRow[];
  categories: AdminAccountingFinancialReportCategoryRow[];
  summary: AdminFinancialReportSummary;
}

export async function fetchAdminFinancialReports(params?: {
  branchId?: string;
  startDate?: string;
  endDate?: string;
}): Promise<AdminFinancialReportsNormalizedData> {
  const qs = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    qs.set('branchId', params.branchId);
  }
  if (params?.startDate) {
    qs.set('startDate', params.startDate);
  }
  if (params?.endDate) {
    qs.set('endDate', params.endDate);
  }
  const url = qs.toString()
    ? `${ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API.FINANCIAL}?${qs.toString()}`
    : ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API.FINANCIAL;

  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) {
    throw new ApiResponseError(res.message || 'Failed to load financial reports', {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
      validationErrors: res.validationErrors,
    });
  }

  const parsed = RawFinancialReportPayloadSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new Error('Invalid financial report payload returned from server.');
  }

  const monthlyRows: AdminAccountingFinancialReportPeriodRow[] = (parsed.data.monthly ?? []).map((m) => ({
    month: String(m.month ?? ''),
    incomeMinor: Number(m.incomeMinor ?? 0),
    expenseMinor: Number(m.expenseMinor ?? 0),
  }));

  const categories: AdminAccountingFinancialReportCategoryRow[] = (parsed.data.expenseByCategory ?? []).map((c) => ({
    category: String(c.category ?? 'Miscellaneous'),
    amountMinor: Number(c.amountMinor ?? 0),
    pct: Number(c.pct ?? 0),
  }));

  const derivedIncome = monthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0);
  const derivedExpense = monthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0);
  const totalIncomeMinor =
    parsed.data.totalIncomeMinor !== undefined ? Number(parsed.data.totalIncomeMinor) : derivedIncome;
  const totalExpenseMinor =
    parsed.data.totalExpenseMinor !== undefined ? Number(parsed.data.totalExpenseMinor) : derivedExpense;
  const totalRefundsMinor =
    parsed.data.totalRefundsMinor !== undefined ? Number(parsed.data.totalRefundsMinor) : 0;
  const netProfitMinor =
    parsed.data.netProfitMinor !== undefined
      ? Number(parsed.data.netProfitMinor)
      : totalIncomeMinor - totalExpenseMinor - totalRefundsMinor;

  return {
    monthlyRows,
    categories,
    summary: {
      totalIncomeMinor: Number.isFinite(totalIncomeMinor) ? totalIncomeMinor : derivedIncome,
      totalExpenseMinor: Number.isFinite(totalExpenseMinor) ? totalExpenseMinor : derivedExpense,
      totalRefundsMinor: Number.isFinite(totalRefundsMinor) ? totalRefundsMinor : 0,
      netProfitMinor: Number.isFinite(netProfitMinor) ? netProfitMinor : derivedIncome - derivedExpense,
      currency: parsed.data.currency ?? 'INR',
    },
  };
}
