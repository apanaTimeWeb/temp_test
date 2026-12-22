// RESPONSIBILITY: Parameterized read-only SQL aggregation for P&L across admin_payments, admin_expenses, and admin_refunds (Rule 7, Rule 71, Rule 89).
// FLOW: AdminAccountingFinancialReportsService -> AdminAccountingFinancialReportsRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-constants/admin-accounting-financial-reports.constants.js';
import { AdminAccountingFinancialReportsMapper } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-mappers/admin-accounting-financial-reports.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminAccountingFinancialReportDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-domain/admin-accounting-financial-reports.domain.js';
import type {
  FinancialReportCategoryRow,
  FinancialReportMonthlyRow,
  FinancialReportSummaryRow,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-types/admin-accounting-financial-reports.types.js';

@Injectable()
export class AdminAccountingFinancialReportsRepository {
  /**
   * [Scope: TENANT_DB] Aggregates P&L summary, monthly series, and category breakdown in parallel with BigInt precision.
   * Refund date filters respect processed_date first, falling back to created_at in the tenant IANA business timezone.
   */
  async getFinancialReport(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<AdminAccountingFinancialReportDomain> {
    const sharedParams: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      sharedParams.push(branchId);
      branchFilter = ` AND branch_id = $${sharedParams.length}::uuid`;
    }

    let payDateFilter = '';
    let expDateFilter = '';
    let refDateFilter = '';
    if (startDate) {
      sharedParams.push(startDate);
      const idx = `$${sharedParams.length}::date`;
      payDateFilter += ` AND payment_date >= ${idx}`;
      expDateFilter += ` AND expense_date >= ${idx}`;
      refDateFilter += ` AND COALESCE(processed_date, (created_at AT TIME ZONE tenant_tz.tz)::date) >= ${idx}`;
    }
    if (endDate) {
      sharedParams.push(endDate);
      const idx = `$${sharedParams.length}::date`;
      payDateFilter += ` AND payment_date <= ${idx}`;
      expDateFilter += ` AND expense_date <= ${idx}`;
      refDateFilter += ` AND COALESCE(processed_date, (created_at AT TIME ZONE tenant_tz.tz)::date) <= ${idx}`;
    }

    const monthlyParams = [
      ...sharedParams,
      ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_TIMEZONE,
    ];
    const monthlyTzParam = `$${monthlyParams.length}::text`;
    const summaryParams = [
      ...monthlyParams,
      ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_CURRENCY,
    ];
    const tzParam = `$${summaryParams.length - 1}::text`;
    const currencyParam = `$${summaryParams.length}::text`;

    const [summaryRows, monthlyRows, catRows] = await Promise.all([
      manager.query(
        `WITH tenant_tz AS (
           SELECT COALESCE(
             (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
             ${tzParam}
           ) AS tz
         )
         SELECT
           (SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)::text
              FROM public.admin_payments
             WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED')${branchFilter}${payDateFilter}) AS total_income_minor,
           (SELECT COALESCE(SUM(amount_minor), 0)::text
              FROM public.admin_expenses
             WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'APPROVED'${branchFilter}${expDateFilter}) AS total_expense_minor,
           (SELECT COALESCE(SUM(refund_amount_minor), 0)::text
              FROM public.admin_refunds CROSS JOIN tenant_tz
             WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PROCESSED', 'DISBURSED')${branchFilter}${refDateFilter}) AS total_refunds_minor,
           COALESCE(
             (SELECT MAX(currency) FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}),
             (SELECT MAX(currency) FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}),
             ${currencyParam}
           ) AS currency`,
        summaryParams,
      ) as Promise<FinancialReportSummaryRow[]>,
      manager.query(
        `WITH tenant_tz AS (
           SELECT COALESCE(
             (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
             ${monthlyTzParam}
           ) AS tz
         ),
         income_m AS (
           SELECT to_char(date_trunc('month', payment_date), 'YYYY-MM') AS month_key,
                  COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0) AS amt
             FROM public.admin_payments
            WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED', 'SUCCESS', 'VERIFIED', 'SETTLED')${branchFilter}${payDateFilter}
            GROUP BY 1
         ),
         expense_m AS (
           SELECT to_char(date_trunc('month', expense_date), 'YYYY-MM') AS month_key,
                  COALESCE(SUM(amount_minor), 0) AS amt
             FROM public.admin_expenses
            WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'APPROVED'${branchFilter}${expDateFilter}
            GROUP BY 1
         ),
         refund_m AS (
           SELECT to_char(date_trunc('month', COALESCE(processed_date, (created_at AT TIME ZONE tenant_tz.tz)::date)), 'YYYY-MM') AS month_key,
                  COALESCE(SUM(refund_amount_minor), 0) AS amt
             FROM public.admin_refunds CROSS JOIN tenant_tz
            WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PROCESSED', 'DISBURSED')${branchFilter}${refDateFilter}
            GROUP BY 1
         )
         SELECT COALESCE(i.month_key, e.month_key, r.month_key) AS month_key,
                COALESCE(i.amt, 0)::text AS income_minor,
                COALESCE(e.amt, 0)::text AS expense_minor,
                COALESCE(r.amt, 0)::text AS refund_minor
           FROM income_m i
           FULL OUTER JOIN expense_m e ON e.month_key = i.month_key
           FULL OUTER JOIN refund_m r ON r.month_key = COALESCE(i.month_key, e.month_key)
          ORDER BY month_key ASC`,
        monthlyParams,
      ) as Promise<FinancialReportMonthlyRow[]>,
      manager.query(
        `SELECT COALESCE(NULLIF(TRIM(category_name), ''), 'Miscellaneous') AS category,
                COALESCE(SUM(amount_minor), 0)::text AS amount_minor
           FROM public.admin_expenses
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'APPROVED'${branchFilter}${expDateFilter}
          GROUP BY 1
          ORDER BY SUM(amount_minor) DESC, category ASC`,
        sharedParams,
      ) as Promise<FinancialReportCategoryRow[]>,
    ]);

    return AdminAccountingFinancialReportsMapper.toDomain(
      { libraryId, branchId, startDate, endDate },
      summaryRows[0],
      monthlyRows,
      catRows,
    );
  }
}
