// RESPONSIBILITY: Parameterized SQL aggregation for P&L across admin_payments, admin_expenses, and admin_refunds.
// FLOW: AdminAccountingFinancialReportsService -> AdminAccountingFinancialReportsRepository -> PostgreSQL (admin_payments, admin_expenses, admin_refunds, income_m, expense_m)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type {
  AdminAccountingFinancialReportDomain,
  AdminFinancialReportCategoryBreakdown,
  AdminFinancialReportMonthlyPoint,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-domain/admin-accounting-financial-reports.domain.js';

interface SummaryRow {
  total_income_minor: string | null;
  total_expense_minor: string | null;
  total_refunds_minor: string | null;
  currency?: string | null;
}

interface MonthlyRow {
  month_key: string;
  income_minor: string;
  expense_minor: string;
}

interface CategoryRow {
  category: string;
  amount_minor: string;
}

/**
 * [Scope: TENANT_DB] admin-accounting-financial-reports.repository implementation.
 */
@Injectable()
export class AdminAccountingFinancialReportsRepository {
  async getFinancialReport(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<AdminAccountingFinancialReportDomain> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }

    let payDateFilter = '';
    let expDateFilter = '';
    let refDateFilter = '';
    if (startDate) {
      params.push(startDate);
      const idx = `$${params.length}::date`;
      payDateFilter += ` AND payment_date >= ${idx}`;
      expDateFilter += ` AND expense_date >= ${idx}`;
      refDateFilter += ` AND created_at::date >= ${idx}`;
    }
    if (endDate) {
      params.push(endDate);
      const idx = `$${params.length}::date`;
      payDateFilter += ` AND payment_date <= ${idx}`;
      expDateFilter += ` AND expense_date <= ${idx}`;
      refDateFilter += ` AND created_at::date <= ${idx}`;
    }

    const summaryRows = (await manager.query(
      `SELECT
        (SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)::text
           FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'SUCCESS', 'VERIFIED', 'SETTLED')${branchFilter}${payDateFilter}) AS total_income_minor,
        (SELECT COALESCE(SUM(amount_minor), 0)::text
           FROM public.admin_expenses
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'REJECTED'${branchFilter}${expDateFilter}) AS total_expense_minor,
        (SELECT COALESCE(SUM(refund_amount_minor), 0)::text
           FROM public.admin_refunds
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PROCESSED', 'COMPLETED', 'APPROVED')${branchFilter}${refDateFilter}) AS total_refunds_minor,
        COALESCE(
          (SELECT MAX(currency)
             FROM public.admin_payments
            WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}),
          'INR'
        ) AS currency`,
      params,
    )) as SummaryRow[];

    const summary = summaryRows[0] ?? {
      total_income_minor: '0',
      total_expense_minor: '0',
      total_refunds_minor: '0',
      currency: 'INR',
    };

    const totalIncome = BigInt(summary.total_income_minor ?? '0');
    const totalExpense = BigInt(summary.total_expense_minor ?? '0');
    const totalRefunds = BigInt(summary.total_refunds_minor ?? '0');
    const netProfit = totalIncome - totalExpense - totalRefunds;

    const monthlyRows = (await manager.query(
      `WITH income_m AS (
         SELECT to_char(date_trunc('month', payment_date), 'YYYY-MM') AS month_key,
                COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0) AS amt
           FROM public.admin_payments
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'SUCCESS', 'VERIFIED', 'SETTLED')${branchFilter}${payDateFilter}
          GROUP BY 1
       ),
       expense_m AS (
         SELECT to_char(date_trunc('month', expense_date), 'YYYY-MM') AS month_key,
                COALESCE(SUM(amount_minor), 0) AS amt
           FROM public.admin_expenses
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'REJECTED'${branchFilter}${expDateFilter}
          GROUP BY 1
       )
       SELECT COALESCE(i.month_key, e.month_key) AS month_key,
              COALESCE(i.amt, 0)::text AS income_minor,
              COALESCE(e.amt, 0)::text AS expense_minor
         FROM income_m i
         FULL OUTER JOIN expense_m e ON e.month_key = i.month_key
        ORDER BY month_key ASC`,
      params,
    )) as MonthlyRow[];

    const monthly: AdminFinancialReportMonthlyPoint[] = monthlyRows.map((row) => {
      const inc = BigInt(row.income_minor);
      const exp = BigInt(row.expense_minor);
      return {
        month: row.month_key,
        incomeMinor: inc.toString(),
        expenseMinor: exp.toString(),
        netMinor: (inc - exp).toString(),
      };
    });

    const catRows = (await manager.query(
      `SELECT COALESCE(NULLIF(TRIM(category_name), ''), 'Miscellaneous') AS category,
              COALESCE(SUM(amount_minor), 0)::text AS amount_minor
         FROM public.admin_expenses
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'REJECTED'${branchFilter}${expDateFilter}
        GROUP BY 1
        ORDER BY SUM(amount_minor) DESC`,
      params,
    )) as CategoryRow[];

    const expenseByCategory: AdminFinancialReportCategoryBreakdown[] = catRows.map((row) => {
      const amt = BigInt(row.amount_minor);
      const pct = totalExpense > 0n ? Number((amt * 100n) / totalExpense) : 0;
      return {
        category: row.category,
        amountMinor: amt.toString(),
        pct,
      };
    });

    return {
      libraryId,
      branchId: branchId ?? null,
      startDate: startDate ?? null,
      endDate: endDate ?? null,
      totalIncomeMinor: totalIncome.toString(),
      totalExpenseMinor: totalExpense.toString(),
      totalRefundsMinor: totalRefunds.toString(),
      netProfitMinor: netProfit.toString(),
      currency: summary.currency ?? 'INR',
      monthly,
      expenseByCategory,
    };
  }
}
