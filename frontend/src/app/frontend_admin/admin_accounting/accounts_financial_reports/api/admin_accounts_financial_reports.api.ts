import { ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/config/admin_accounts_financial_reports.url_config';
import type {
  AdminAccountingFinancialReportCategoryRow,
  AdminAccountingFinancialReportPeriodRow,
} from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/types/AdminAccountsFinancialReportsTypes';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { z } from 'zod';

const SafeMinorSchema = z.union([z.string().regex(/^-?\d+$/), z.number().int().finite()]);

const RawMonthlyRowSchema = z.object({
  month: z.union([z.string(), z.number()]),
  incomeMinor: SafeMinorSchema,
  expenseMinor: SafeMinorSchema,
  refundMinor: SafeMinorSchema.optional(),
}).passthrough();

const RawCategoryRowSchema = z.object({
  category: z.string(),
  amountMinor: SafeMinorSchema,
  pct: z.number().finite(),
}).passthrough();

const RawFinancialReportPayloadSchema = z.object({
  totalIncomeMinor: SafeMinorSchema.optional(),
  totalExpenseMinor: SafeMinorSchema.optional(),
  totalRefundsMinor: SafeMinorSchema.optional(),
  netProfitMinor: SafeMinorSchema.optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
  monthly: z.array(RawMonthlyRowSchema).optional(),
  expenseByCategory: z.array(RawCategoryRowSchema).optional(),
}).passthrough();

function parseSafeMinor(value: string | number, field: string): number {
  const big = typeof value === 'number' ? BigInt(Math.trunc(value)) : BigInt(value);
  const num = Number(big);
  if (!Number.isSafeInteger(num)) {
    throw new Error(`Financial report field "${field}" exceeds safe integer precision.`);
  }
  return num;
}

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
    month: String(m.month),
    incomeMinor: parseSafeMinor(m.incomeMinor, 'monthly.incomeMinor'),
    expenseMinor: parseSafeMinor(m.expenseMinor, 'monthly.expenseMinor'),
    refundMinor: m.refundMinor !== undefined ? parseSafeMinor(m.refundMinor, 'monthly.refundMinor') : 0,
  }));

  const categories: AdminAccountingFinancialReportCategoryRow[] = (parsed.data.expenseByCategory ?? []).map((c) => ({
    category: String(c.category),
    amountMinor: parseSafeMinor(c.amountMinor, 'expenseByCategory.amountMinor'),
    pct: c.pct,
  }));

  const derivedIncome = monthlyRows.reduce((sum, item) => sum + item.incomeMinor, 0);
  const derivedExpense = monthlyRows.reduce((sum, item) => sum + item.expenseMinor, 0);
  const totalIncomeMinor =
    parsed.data.totalIncomeMinor !== undefined ? parseSafeMinor(parsed.data.totalIncomeMinor, 'totalIncomeMinor') : derivedIncome;
  const totalExpenseMinor =
    parsed.data.totalExpenseMinor !== undefined ? parseSafeMinor(parsed.data.totalExpenseMinor, 'totalExpenseMinor') : derivedExpense;
  const totalRefundsMinor =
    parsed.data.totalRefundsMinor !== undefined ? parseSafeMinor(parsed.data.totalRefundsMinor, 'totalRefundsMinor') : 0;
  const netProfitMinor =
    parsed.data.netProfitMinor !== undefined
      ? parseSafeMinor(parsed.data.netProfitMinor, 'netProfitMinor')
      : totalIncomeMinor - totalExpenseMinor - totalRefundsMinor;

  return {
    monthlyRows,
    categories,
    summary: {
      totalIncomeMinor,
      totalExpenseMinor,
      totalRefundsMinor,
      netProfitMinor,
      currency: parsed.data.currency ?? 'INR',
    },
  };
}
