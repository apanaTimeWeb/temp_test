// RESPONSIBILITY: Executes parameterized PostgreSQL invoice totals and paginated ledger reads for analytics-billing-reports (Rule 7).
// FLOW: SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsReadRepository -> PostgreSQL (superadmin_billing_invoices)

import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  BILLING_INVOICE_DATE_SQL_EXPR,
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
  FROM public.superadmin_billing_invoices_records i
  LEFT JOIN public.libraries l ON l.id::text = i.library_id AND l.deleted_at IS NULL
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
        `SELECT COALESCE(SUM(ROUND(COALESCE(paid_amount, 0) * 100)::bigint) FILTER (WHERE UPPER(COALESCE(status, '')) IN ('PAID', 'PARTIALLY PAID')), 0)::text AS paid_minor,
                COALESCE(SUM(ROUND(COALESCE(amount, 0) * 100)::bigint), 0)::text AS total_minor
         FROM public.superadmin_billing_invoices_records i
         WHERE i.deleted_at IS NULL
           AND ($1::uuid IS NULL OR i.library_id = $1::text)
           AND ($2::timestamptz IS NULL OR ${BILLING_INVOICE_DATE_SQL_EXPR} >= $2::timestamptz)
           AND ($3::timestamptz IS NULL OR ${BILLING_INVOICE_DATE_SQL_EXPR} <= $3::timestamptz)`,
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
             COALESCE(i.invoice_number, 'DRAFT-' || LEFT(i.id, 8)) AS invoice_number,
             COALESCE(l.name, i.tenant, 'Platform Tenant') AS library_name,
             i.legal_name AS billing_name,
             COALESCE(NULLIF(BTRIM(i.plan_name), ''), 'Custom / Direct') AS plan_name,
             UPPER(COALESCE(i.billing_cycle, 'MONTHLY')) AS billing_cycle,
             ROUND(COALESCE(i.amount, 0) * 100)::bigint::text AS amount_minor,
             ROUND((COALESCE(i.cgst, 0) + COALESCE(i.sgst, 0) + COALESCE(i.igst, 0)) * 100)::bigint::text AS tax_minor,
             UPPER(COALESCE(i.status, 'PENDING')) AS payment_status,
             COALESCE(i.method, 'INVOICE') AS payment_method,
             COALESCE(i.payment_reference, i.utr, '') AS transaction_id,
             COALESCE(NULLIF(BTRIM(i.invoice_date), ''), TO_CHAR(i.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')) AS invoice_date,
             COALESCE(NULLIF(BTRIM(i.due_date), ''), TO_CHAR(i.updated_at + INTERVAL '15 days', 'YYYY-MM-DD')) AS due_date,
             i.verified_at AS paid_at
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
