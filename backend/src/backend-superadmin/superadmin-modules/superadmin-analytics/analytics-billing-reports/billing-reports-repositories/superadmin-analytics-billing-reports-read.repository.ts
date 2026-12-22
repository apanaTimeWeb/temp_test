// RESPONSIBILITY: Executes parameterized PostgreSQL invoice totals and paginated ledger reads for analytics-billing-reports (Rule 7).
// FLOW: SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsReadRepository -> PostgreSQL (superadmin_billing_invoices)

import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { resolvePaginationBounds } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-domain/superadmin-analytics-billing-reports.domain.js';
import { SuperadminAnalyticsBillingReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';
import {
  buildBillingInvoiceFilterPredicate,
  resolveBillingSortExpression,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports-filter.mapper.js';
import { mapInvoiceItemRows } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-mappers/superadmin-analytics-billing-reports.mapper.js';

import type {
  BillingInvoiceTotalsFilter,
  BillingInvoiceTotalsResult,
  BillingReportTableRecordItem,
  CountSqlRow,
  InvoiceItemSqlRow,
  InvoiceTotalsSqlRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';
import type { DataSource } from 'typeorm';

const INVOICE_FROM_JOINS = `
  FROM public.superadmin_billing_invoices i
  LEFT JOIN public.libraries l ON l.id = i.library_id AND l.deleted_at IS NULL
  LEFT JOIN public.superadmin_saas_subscriptions s ON s.id = i.subscription_id AND s.deleted_at IS NULL
  LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT payment_method, provider_reference, occurred_at
    FROM public.superadmin_billing_payment_receipts r
    WHERE r.invoice_id = i.id
    ORDER BY r.occurred_at DESC
    LIMIT 1
  ) pr ON true
`;

/**
 * Parameterized PostgreSQL read repository for invoice totals and paginated ledger rows.
 * Intent: Execute scoped SELECT queries on MASTER_DB billing tables without leaking ORM entities (Rule 89).
 * Edge Cases: Fails fast if DataSource is uninitialized; sanitizes database errors before throwing.
 * Side Effects: Read-only SELECT queries.
 * AI Notes: Write/audit operations live in WriteRepository; KPI/trend/options live in AnalyticsRepository (Rule 7).
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsReadRepository {
  private readonly logger = new Logger(SuperadminAnalyticsBillingReportsReadRepository.name);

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

  /**
   * @description Aggregates paid and total invoice minor units from `superadmin_billing_invoices`.
   * @param filter - Optional libraryId UUID and ISO-8601 date range bounds.
   * @returns Promise resolving to BIGINT-safe string totals `paidMinor` and `totalMinor`.
   * @throws SuperadminAnalyticsBillingReportsInternalException on uninitialized DB or query failure.
   */
  async getInvoiceTotals(filter: BillingInvoiceTotalsFilter = {}): Promise<BillingInvoiceTotalsResult> {
    const ds = this.assertReady();
    try {
      const [inv] = (await ds.query(
        `SELECT COALESCE(SUM(amount_minor) FILTER (WHERE UPPER(COALESCE(payment_status, '')) = 'PAID'), 0)::text AS paid_minor,
                COALESCE(SUM(amount_minor), 0)::text AS total_minor
         FROM public.superadmin_billing_invoices
         WHERE deleted_at IS NULL
           AND ($1::uuid IS NULL OR library_id = $1::uuid)
           AND ($2::timestamptz IS NULL OR created_at >= $2::timestamptz)
           AND ($3::timestamptz IS NULL OR created_at <= $3::timestamptz)`,
        [filter.libraryId ?? null, filter.startDate ?? null, filter.endDate ?? null],
      )) as InvoiceTotalsSqlRow[];
      return { paidMinor: String(inv?.paid_minor ?? '0'), totalMinor: String(inv?.total_minor ?? '0') };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsBillingReportsInternalException) throw err;
      this.logger.error('Failed to aggregate billing invoice totals.');
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.TOTALS_QUERY_FAILED,
      );
    }
  }

  /**
   * @description Fetches paginated invoice ledger records and matching total count.
   * @param filter - Validated billing filter, pagination, and allowlisted sort parameters.
   * @returns Promise resolving to `{ items, totalCount }`.
   * @throws SuperadminAnalyticsBillingReportsInternalException on uninitialized DB or query failure.
   */
  async getInvoiceItemsAndCount(filter: BillingInvoiceTotalsFilter = {}): Promise<{
    readonly items: BillingReportTableRecordItem[];
    readonly totalCount: number;
  }> {
    const ds = this.assertReady();
    const { limit, offset } = resolvePaginationBounds(filter.page, filter.limit);
    const sortExpr = resolveBillingSortExpression(filter.sortBy);
    const sortDir = filter.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const { whereClause, params } = buildBillingInvoiceFilterPredicate(filter);

    try {
      const [countRows, itemRows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS total_count ${INVOICE_FROM_JOINS} WHERE ${whereClause}`, params) as Promise<CountSqlRow[]>,
        ds.query(
          `SELECT
             i.id,
             COALESCE(i.invoice_number, 'DRAFT-' || LEFT(i.id::text, 8)) AS invoice_number,
             COALESCE(l.name, i.billing_name, 'Platform Tenant') AS library_name,
             i.billing_name,
             COALESCE(p.name, 'Custom / Direct') AS plan_name,
             COALESCE(i.billing_cycle, 'MONTHLY') AS billing_cycle,
             i.amount_minor::text AS amount_minor,
             i.tax_minor::text AS tax_minor,
             UPPER(COALESCE(i.payment_status, 'PENDING')) AS payment_status,
             COALESCE(pr.payment_method, 'INVOICE') AS payment_method,
             COALESCE(pr.provider_reference, '') AS transaction_id,
             COALESCE(i.issued_at, i.created_at) AS invoice_date,
             COALESCE(i.due_date::text, TO_CHAR(i.created_at + INTERVAL '15 days', 'YYYY-MM-DD')) AS due_date,
             pr.occurred_at AS paid_at
           ${INVOICE_FROM_JOINS}
           WHERE ${whereClause}
           ORDER BY ${sortExpr} ${sortDir}, i.id DESC
           LIMIT $10::int OFFSET $11::int`,
          [...params, limit, offset],
        ) as Promise<InvoiceItemSqlRow[]>,
      ]);
      return {
        items: mapInvoiceItemRows(itemRows),
        totalCount: Number(countRows[0]?.total_count ?? 0),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsBillingReportsInternalException) throw err;
      this.logger.error('Failed to load paginated billing invoice ledger.');
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.OVERVIEW_QUERY_FAILED,
      );
    }
  }
}
