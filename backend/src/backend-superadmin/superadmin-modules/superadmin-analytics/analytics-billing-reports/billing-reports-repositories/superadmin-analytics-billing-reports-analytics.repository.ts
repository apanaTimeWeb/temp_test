// RESPONSIBILITY: Executes parameterized PostgreSQL KPI, trend, plan-wise breakdown, and filter-option analytics queries (Rule 7).
// FLOW: SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsAnalyticsRepository -> PostgreSQL

import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  BILLING_INVOICE_DATE_SQL_EXPR,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';
import {
  BILLING_INVOICE_ANALYTICS_FROM_JOINS,
  buildBillingInvoiceFilterPredicate,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports-filter.mapper.js';
import {
  mapPlanWiseRows,
  mapTrendRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports.mapper.js';

import type {
  BillingInvoiceTotalsFilter,
  BillingReportAnalyticsBreakdown,
  BillingReportFilterOptions,
  DetailedKpiSqlRow,
  IdNameSqlRow,
  NameSqlRow,
  PlanWiseSqlRow,
  TrendSqlRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';
import type { DataSource } from 'typeorm';

/**
 * Parameterized PostgreSQL analytics repository for KPI summaries, plan breakdown, revenue trends, and dropdown options.
 * Intent: Keep concern-split analytics queries isolated from ledger reads and audit writes (Rule 7, Rule 75).
 * Edge Cases: Joins immutable `superadmin_billing_credit_notes` via filtered_invoices CTE (no deleted_at assumption).
 * Side Effects: Read-only SELECT aggregations.
 * AI Notes: Never returns raw ORM entities or swallows PostgreSQL failures.
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsAnalyticsRepository {
  private readonly logger = new Logger(SuperadminAnalyticsBillingReportsAnalyticsRepository.name);
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}
  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.DB_NOT_INITIALIZED,
      );
    }
    return this.dataSource;
  }
  async getKpiAndBreakdown(filter: BillingInvoiceTotalsFilter = {}): Promise<BillingReportAnalyticsBreakdown> {
    const ds = this.assertReady();
    const { whereClause, params } = buildBillingInvoiceFilterPredicate(filter);

    try {
      const mrrParams = [filter.libraryId ?? null, filter.plan ?? null, filter.status ?? null, filter.adminId ?? null];
      const [kpiRows, planRows, trendRows, mrrRows] = await Promise.all([
        ds.query(
          `WITH filtered_invoices AS (
             SELECT i.id,
                    ROUND(COALESCE(i.amount, 0) * 100)::bigint AS amount_minor,
                    ROUND(COALESCE(i.paid_amount, 0) * 100)::bigint AS paid_minor,
                    ROUND(COALESCE(i.balance_due, i.amount, 0) * 100)::bigint AS balance_minor,
                    UPPER(COALESCE(i.status, 'PENDING')) AS payment_status,
                    COALESCE((SELECT SUM(cn.amount_minor) FROM public.superadmin_billing_credit_note_records cn WHERE cn.invoice_id = i.id), 0)::bigint AS cn_minor,
                    'INR'::text AS currency
             ${BILLING_INVOICE_ANALYTICS_FROM_JOINS} WHERE ${whereClause}
           )
           SELECT
             COALESCE(SUM(GREATEST(0::bigint, fi.paid_minor - fi.cn_minor)) FILTER (WHERE fi.payment_status IN ('PAID', 'PARTIALLY PAID', 'REFUNDED')), 0)::text AS paid_minor,
             COALESCE(SUM(fi.amount_minor), 0)::text AS total_minor,
             COUNT(*) FILTER (WHERE fi.payment_status IN ('PENDING', 'OVERDUE', 'PARTIALLY PAID'))::int AS pending_count,
             COALESCE(SUM(fi.balance_minor) FILTER (WHERE fi.payment_status IN ('PENDING', 'OVERDUE', 'PARTIALLY PAID')), 0)::text AS pending_minor,
             COUNT(*) FILTER (WHERE fi.payment_status = 'FAILED')::int AS failed_count,
             COALESCE(SUM(fi.balance_minor) FILTER (WHERE fi.payment_status = 'FAILED'), 0)::text AS failed_minor,
             (SELECT COUNT(*)::int FROM public.superadmin_billing_credit_note_records cn WHERE EXISTS (SELECT 1 FROM filtered_invoices fi2 WHERE fi2.id = cn.invoice_id)) AS refunds_count,
             (SELECT COALESCE(SUM(cn.amount_minor), 0)::text FROM public.superadmin_billing_credit_note_records cn WHERE EXISTS (SELECT 1 FROM filtered_invoices fi2 WHERE fi2.id = cn.invoice_id)) AS refund_minor,
             MIN(fi.currency) AS primary_currency
           FROM filtered_invoices fi`,
          params,
        ) as Promise<DetailedKpiSqlRow[]>,
        ds.query(
          `SELECT COALESCE(NULLIF(BTRIM(i.plan_name), ''), 'Custom / Direct') AS plan_name,
                  COALESCE(SUM(GREATEST(0::bigint, ROUND(COALESCE(i.paid_amount, 0) * 100)::bigint - COALESCE((SELECT SUM(cn.amount_minor) FROM public.superadmin_billing_credit_note_records cn WHERE cn.invoice_id = i.id), 0)::bigint)) FILTER (WHERE UPPER(COALESCE(i.status, '')) IN ('PAID', 'PARTIALLY PAID', 'REFUNDED')), 0)::text AS revenue_minor,
                  COUNT(DISTINCT i.library_id)::int AS subscriber_count
           ${BILLING_INVOICE_ANALYTICS_FROM_JOINS} WHERE ${whereClause}
           GROUP BY COALESCE(NULLIF(BTRIM(i.plan_name), ''), 'Custom / Direct')
           ORDER BY COALESCE(SUM(GREATEST(0::bigint, ROUND(COALESCE(i.paid_amount, 0) * 100)::bigint - COALESCE((SELECT SUM(cn.amount_minor) FROM public.superadmin_billing_credit_note_records cn WHERE cn.invoice_id = i.id), 0)::bigint)) FILTER (WHERE UPPER(COALESCE(i.status, '')) IN ('PAID', 'PARTIALLY PAID', 'REFUNDED')), 0) DESC,
                    SUM(COALESCE(i.amount, 0)) DESC NULLS LAST`,
          params,
        ) as Promise<PlanWiseSqlRow[]>,
        ds.query(
          `SELECT TO_CHAR(DATE_TRUNC('month', ${BILLING_INVOICE_DATE_SQL_EXPR}), 'YYYY-MM') AS period,
                  COALESCE(SUM(GREATEST(0::bigint, ROUND(COALESCE(i.paid_amount, 0) * 100)::bigint - COALESCE((SELECT SUM(cn.amount_minor) FROM public.superadmin_billing_credit_note_records cn WHERE cn.invoice_id = i.id), 0)::bigint)) FILTER (WHERE UPPER(COALESCE(i.status, '')) IN ('PAID', 'PARTIALLY PAID', 'REFUNDED')), 0)::text AS collected_minor,
                  COALESCE(SUM(ROUND(COALESCE(i.balance_due, i.amount, 0) * 100)::bigint) FILTER (WHERE UPPER(COALESCE(i.status, 'PENDING')) IN ('PENDING', 'OVERDUE', 'PARTIALLY PAID')), 0)::text AS pending_minor
           ${BILLING_INVOICE_ANALYTICS_FROM_JOINS} WHERE ${whereClause}
           GROUP BY DATE_TRUNC('month', ${BILLING_INVOICE_DATE_SQL_EXPR}) ORDER BY DATE_TRUNC('month', ${BILLING_INVOICE_DATE_SQL_EXPR}) ASC`,
          params,
        ) as Promise<TrendSqlRow[]>,
        ds.query(
          `SELECT COALESCE(SUM(CASE UPPER(COALESCE(s.billing_cycle, 'MONTHLY'))
                    WHEN 'YEARLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 12)
                    WHEN 'HALF_YEARLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 6)
                    WHEN 'QUARTERLY' THEN ROUND(COALESCE(s.recurring_amount_minor, 0)::numeric / 3)
                    ELSE COALESCE(s.recurring_amount_minor, 0)::numeric END), 0)::bigint::text AS mrr_minor
           FROM public.superadmin_saas_subscriptions s
           INNER JOIN public.libraries l ON l.id = s.library_id AND l.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           WHERE s.deleted_at IS NULL AND UPPER(s.status) IN ('ACTIVE', 'TRIAL')
             AND UPPER(COALESCE(NULLIF(BTRIM(s.currency), ''), 'INR')) = 'INR'
             AND (s.starts_at IS NULL OR s.starts_at <= NOW())
             AND (s.expires_at IS NULL OR s.expires_at > NOW())
             AND ($1::uuid IS NULL OR s.library_id = $1::uuid) AND ($2::text IS NULL OR COALESCE(NULLIF(BTRIM(p.name), ''), '') = $2::text)
             AND ($3::text IS NULL OR UPPER(l.status) = UPPER($3::text)) AND ($4::text IS NULL OR COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) = $4::text)`,
          mrrParams,
        ) as Promise<Array<{ mrr_minor?: string | null }>>,
      ]);

      const kpi = kpiRows[0] ?? {};
      const totalMinorStr = String(kpi.total_minor ?? '0');
      const netRevenueMinorBig = BigInt(String(kpi.paid_minor ?? '0'));
      const mrrMinorBig = BigInt(String(mrrRows[0]?.mrr_minor ?? '0'));

      return {
        totals: { paidMinor: netRevenueMinorBig.toString(), totalMinor: totalMinorStr },
        currency: kpi.primary_currency ?? 'INR',
        kpis: {
          totalRevenueMinor: Number(netRevenueMinorBig),
          mrrMinor: Number(mrrMinorBig),
          yrrMinor: Number(mrrMinorBig * 12n),
          pendingInvoicesCount: Number(kpi.pending_count ?? 0),
          pendingAmountMinor: Number(kpi.pending_minor ?? 0),
          failedPaymentsCount: Number(kpi.failed_count ?? 0),
          failedAmountMinor: Number(kpi.failed_minor ?? 0),
          refundsCount: Number(kpi.refunds_count ?? 0),
          refundAmountMinor: Number(kpi.refund_minor ?? 0),
          planWiseIncome: mapPlanWiseRows(planRows),
        },
        revenueTrend: mapTrendRows(trendRows),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsBillingReportsInternalException) throw err;
      this.logger.error('Failed to load billing analytics KPI and breakdown.');
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
      );
    }
  }

  /**
   * @description Loads bounded dropdown filter options for libraries, billing units, owners/admins, and plans.
   * @returns Promise resolving to BillingReportFilterOptions.
   * @throws SuperadminAnalyticsBillingReportsInternalException on uninitialized DB or query failure.
   */
  async getFilterOptions(): Promise<BillingReportFilterOptions> {
    const ds = this.assertReady();
    try {
      const [libRows, branchRows, adminRows, planOptRows] = await Promise.all([
        ds.query(`SELECT id::text AS id, name FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`, [
          SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_LIBRARY_OPTIONS,
        ]) as Promise<IdNameSqlRow[]>,
        ds.query(
          `SELECT DISTINCT COALESCE(NULLIF(BTRIM(i.legal_name), ''), NULLIF(BTRIM(i.tenant), ''), 'Primary HQ') AS id, COALESCE(NULLIF(BTRIM(i.legal_name), ''), NULLIF(BTRIM(i.tenant), ''), 'Primary HQ') AS name
           FROM public.superadmin_billing_invoices_records i WHERE i.deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`,
          [SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_BRANCH_OPTIONS],
        ) as Promise<IdNameSqlRow[]>,
        ds.query(
          `SELECT DISTINCT COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) AS id, COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) AS name
           FROM public.libraries l WHERE l.deleted_at IS NULL AND NULLIF(BTRIM(COALESCE(l.owner_name, l.name)), '') IS NOT NULL
           ORDER BY name ASC LIMIT $1::int`,
          [SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_ADMIN_OPTIONS],
        ) as Promise<IdNameSqlRow[]>,
        ds.query(`SELECT name FROM public.superadmin_saas_plans WHERE deleted_at IS NULL ORDER BY name ASC LIMIT $1::int`, [
          SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_PLAN_OPTIONS,
        ]) as Promise<NameSqlRow[]>,
      ]);

      return {
        libraries: libRows.map((l) => ({ id: l.id, name: l.name })),
        branches: branchRows.map((b) => ({ id: b.id, name: b.name })),
        plans: planOptRows.map((p) => p.name),
        paymentStatuses: [...SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES],
        admins: adminRows.map((a) => ({ id: a.id, name: a.name })),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsBillingReportsInternalException) throw err;
      this.logger.error('Failed to load billing analytics filter options.');
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
      );
    }
  }
}
