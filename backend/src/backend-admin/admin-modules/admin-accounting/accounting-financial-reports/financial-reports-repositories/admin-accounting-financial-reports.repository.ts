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
    let payrollDateFilter = '';
    let forfeitDateFilter = '';
    if (startDate) {
      sharedParams.push(startDate);
      const idx = `$${sharedParams.length}::date`;
      payDateFilter += ` AND payment_date >= ${idx}`;
      expDateFilter += ` AND expense_date >= ${idx}`;
      refDateFilter += ` AND COALESCE(processed_date, (created_at AT TIME ZONE tenant_tz.tz)::date) >= ${idx}`;
      payrollDateFilter += ` AND COALESCE((disbursed_at AT TIME ZONE tenant_tz.tz)::date, to_date(payroll_month || '-01', 'YYYY-MM-DD')) >= ${idx}`;
      forfeitDateFilter += ` AND COALESCE(refunded_date, (updated_at AT TIME ZONE tenant_tz.tz)::date) >= ${idx}`;
    }
    if (endDate) {
      sharedParams.push(endDate);
      const idx = `$${sharedParams.length}::date`;
      payDateFilter += ` AND payment_date <= ${idx}`;
      expDateFilter += ` AND expense_date <= ${idx}`;
      refDateFilter += ` AND COALESCE(processed_date, (created_at AT TIME ZONE tenant_tz.tz)::date) <= ${idx}`;
      payrollDateFilter += ` AND COALESCE((disbursed_at AT TIME ZONE tenant_tz.tz)::date, to_date(payroll_month || '-01', 'YYYY-MM-DD')) <= ${idx}`;
      forfeitDateFilter += ` AND COALESCE(refunded_date, (updated_at AT TIME ZONE tenant_tz.tz)::date) <= ${idx}`;
    }

    const monthlyParams = [...sharedParams, ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_TIMEZONE, ADMIN_ACCOUNTING_FINANCIAL_REPORTS_DEFAULT_CURRENCY];
    const monthlyTzParam = `$${monthlyParams.length - 1}::text`;
    const monthlyCurrencyParam = `$${monthlyParams.length}::text`;
    const tzParam = monthlyTzParam;
    const currencyParam = monthlyCurrencyParam;
    const currencyCte = `report_currency AS (
      SELECT COALESCE(
        (SELECT currency FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED')${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, SUM(amount_minor) DESC, currency ASC LIMIT 1),
        (SELECT currency FROM public.admin_expenses WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'APPROVED'${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, SUM(amount_minor) DESC, currency ASC LIMIT 1),
        (SELECT currency FROM public.admin_staff_payrolls WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'DISBURSED'${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, SUM(net_amount_minor) DESC, currency ASC LIMIT 1),
        (SELECT currency FROM public.admin_security_deposits WHERE library_id = $1::uuid AND deleted_at IS NULL AND (status::text = 'FORFEITED' OR (status::text IN ('REFUNDED', 'HELD') AND COALESCE(deduction_amount_minor, 0) > 0))${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, currency ASC LIMIT 1),
        (SELECT currency FROM public.admin_refunds WHERE library_id = $1::uuid AND deleted_at IS NULL AND security_deposit_id IS NULL AND status::text IN ('PROCESSED', 'DISBURSED')${branchFilter} GROUP BY currency ORDER BY COUNT(*) DESC, currency ASC LIMIT 1),
        ${currencyParam}
      ) AS code
    )`;

    const [summaryRows, monthlyRows, catRows] = await Promise.all([
      manager.query(
        `WITH tenant_tz AS (
           SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), ${tzParam}) AS tz
         ), ${currencyCte}
         SELECT
           ((SELECT COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0)
               FROM public.admin_payments CROSS JOIN report_currency
              WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
                AND status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED')${branchFilter}${payDateFilter})
            + (SELECT COALESCE(SUM(CASE WHEN status::text = 'FORFEITED' THEN deposit_amount_minor ELSE deduction_amount_minor END), 0)
                 FROM public.admin_security_deposits CROSS JOIN tenant_tz CROSS JOIN report_currency
                WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
                  AND (status::text = 'FORFEITED' OR (status::text IN ('REFUNDED', 'HELD') AND COALESCE(deduction_amount_minor, 0) > 0))${branchFilter}${forfeitDateFilter}))::text AS total_income_minor,
           ((SELECT COALESCE(SUM(amount_minor), 0)
               FROM public.admin_expenses CROSS JOIN report_currency
              WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
                AND status::text = 'APPROVED'${branchFilter}${expDateFilter})
            + (SELECT COALESCE(SUM(net_amount_minor), 0)
                 FROM public.admin_staff_payrolls CROSS JOIN tenant_tz CROSS JOIN report_currency
                WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
                  AND status::text = 'DISBURSED'${branchFilter}${payrollDateFilter}))::text AS total_expense_minor,
           (SELECT COALESCE(SUM(rf.refund_amount_minor), 0)::text
              FROM public.admin_refunds rf CROSS JOIN tenant_tz CROSS JOIN report_currency
             WHERE rf.library_id = $1::uuid AND rf.deleted_at IS NULL AND rf.currency = report_currency.code
               AND rf.security_deposit_id IS NULL
               AND rf.status::text IN ('PROCESSED', 'DISBURSED')
               AND (rf.payment_id IS NULL OR EXISTS (
                 SELECT 1 FROM public.admin_payments ap
                  WHERE ap.id = rf.payment_id AND ap.library_id = rf.library_id
                    AND ap.deleted_at IS NULL AND ap.status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED')
               ))${branchFilter.replace('branch_id', 'rf.branch_id')}${refDateFilter.replaceAll('processed_date', 'rf.processed_date').replaceAll('created_at', 'rf.created_at')}) AS total_refunds_minor,
           (SELECT code FROM report_currency) AS currency`,
        monthlyParams,
      ) as Promise<FinancialReportSummaryRow[]>,
      manager.query(
        `WITH tenant_tz AS (
           SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), ${monthlyTzParam}) AS tz
         ), ${currencyCte},
         income_m AS (
           SELECT month_key, SUM(amt) AS amt FROM (
             SELECT to_char(date_trunc('month', payment_date::timestamp), 'YYYY-MM') AS month_key, COALESCE(SUM(amount_minor + COALESCE(late_fee_minor, 0)), 0) AS amt
               FROM public.admin_payments CROSS JOIN report_currency
              WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
                AND status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED')${branchFilter}${payDateFilter}
              GROUP BY 1
             UNION ALL
             SELECT to_char(date_trunc('month', COALESCE(refunded_date, (updated_at AT TIME ZONE tenant_tz.tz)::date)::timestamp), 'YYYY-MM') AS month_key,
                    COALESCE(SUM(CASE WHEN status::text = 'FORFEITED' THEN deposit_amount_minor ELSE deduction_amount_minor END), 0) AS amt
               FROM public.admin_security_deposits CROSS JOIN tenant_tz CROSS JOIN report_currency
              WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
                AND (status::text = 'FORFEITED' OR (status::text IN ('REFUNDED', 'HELD') AND COALESCE(deduction_amount_minor, 0) > 0))${branchFilter}${forfeitDateFilter}
              GROUP BY 1
           ) inc GROUP BY 1
         ),
         expense_m AS (
           SELECT month_key, SUM(amt) AS amt FROM (
             SELECT to_char(date_trunc('month', expense_date::timestamp), 'YYYY-MM') AS month_key, COALESCE(SUM(amount_minor), 0) AS amt
               FROM public.admin_expenses CROSS JOIN report_currency
              WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
                AND status::text = 'APPROVED'${branchFilter}${expDateFilter}
              GROUP BY 1
             UNION ALL
             SELECT to_char(date_trunc('month', COALESCE((disbursed_at AT TIME ZONE tenant_tz.tz)::date, to_date(payroll_month || '-01', 'YYYY-MM-DD'))::timestamp), 'YYYY-MM') AS month_key,
                    COALESCE(SUM(net_amount_minor), 0) AS amt
               FROM public.admin_staff_payrolls CROSS JOIN tenant_tz CROSS JOIN report_currency
              WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
                AND status::text = 'DISBURSED'${branchFilter}${payrollDateFilter}
              GROUP BY 1
           ) exp GROUP BY 1
         ),
         refund_m AS (
           SELECT to_char(date_trunc('month', COALESCE(rf.processed_date, (rf.created_at AT TIME ZONE tenant_tz.tz)::date)::timestamp), 'YYYY-MM') AS month_key,
                  COALESCE(SUM(rf.refund_amount_minor), 0) AS amt
             FROM public.admin_refunds rf CROSS JOIN tenant_tz CROSS JOIN report_currency
            WHERE rf.library_id = $1::uuid AND rf.deleted_at IS NULL AND rf.currency = report_currency.code
              AND rf.security_deposit_id IS NULL
              AND rf.status::text IN ('PROCESSED', 'DISBURSED')
              AND (rf.payment_id IS NULL OR EXISTS (
                SELECT 1 FROM public.admin_payments ap
                 WHERE ap.id = rf.payment_id AND ap.library_id = rf.library_id
                   AND ap.deleted_at IS NULL AND ap.status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED')
              ))${branchFilter.replace('branch_id', 'rf.branch_id')}${refDateFilter.replaceAll('processed_date', 'rf.processed_date').replaceAll('created_at', 'rf.created_at')}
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
        `WITH tenant_tz AS (
           SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), ${tzParam}) AS tz
         ), ${currencyCte}
         SELECT category, SUM(amount_minor)::text AS amount_minor FROM (
           SELECT COALESCE(NULLIF(TRIM(category_name), ''), 'Miscellaneous') AS category,
                  COALESCE(SUM(amount_minor), 0) AS amount_minor
             FROM public.admin_expenses CROSS JOIN report_currency
            WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
              AND status::text = 'APPROVED'${branchFilter}${expDateFilter}
            GROUP BY 1
           UNION ALL
           SELECT 'Staff Payroll' AS category,
                  COALESCE(SUM(net_amount_minor), 0) AS amount_minor
             FROM public.admin_staff_payrolls CROSS JOIN tenant_tz CROSS JOIN report_currency
            WHERE library_id = $1::uuid AND deleted_at IS NULL AND currency = report_currency.code
              AND status::text = 'DISBURSED'${branchFilter}${payrollDateFilter}
         ) combined
         WHERE amount_minor > 0
         GROUP BY category
         ORDER BY SUM(amount_minor) DESC, category ASC`,
        monthlyParams,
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
