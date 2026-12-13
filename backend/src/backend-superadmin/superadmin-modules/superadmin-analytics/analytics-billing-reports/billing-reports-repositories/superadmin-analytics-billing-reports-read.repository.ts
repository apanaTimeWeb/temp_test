// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin billing analytics reports.
// FLOW: SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsReadRepository -> PostgreSQL (superadmin_billing_invoices)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';

import type { DataSource } from 'typeorm';

export interface BillingInvoiceTotalsFilter {
  readonly libraryId?: string;
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface BillingInvoiceTotalsResult {
  readonly paidMinor: string;
  readonly totalMinor: string;
}

interface InvoiceTotalsRow {
  readonly paid_minor?: string | null;
  readonly total_minor?: string | null;
}

/**
 * Parameterized PostgreSQL read repository for superadmin billing analytics.
 * Intent: Aggregate paid and total invoice minor units from `public.superadmin_billing_invoices` without leaking ORM entities.
 * Edge Cases: Propagates PostgreSQL errors via SuperadminAnalyticsBillingReportsInternalException; never conceals SQL failures.
 * Side Effects: Read-only SELECT aggregation.
 * AI Notes: Uses actual schema columns `amount_minor` and `payment_status` on `superadmin_billing_invoices`.
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Aggregates paid and total invoice minor units from `superadmin_billing_invoices`.
   * @param filter - Optional libraryId UUID and ISO-8601 date range bounds.
   * @returns Promise resolving to BIGINT-safe string totals `paidMinor` and `totalMinor`.
   * @throws SuperadminAnalyticsBillingReportsInternalException if DataSource is uninitialized or PostgreSQL query fails.
   */
  async getInvoiceTotals(filter: BillingInvoiceTotalsFilter = {}): Promise<BillingInvoiceTotalsResult> {
    if (!this.dataSource) {
      return { paidMinor: '0', totalMinor: '0' };
    }
    if (!this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        'Database connection is not initialized for billing analytics.',
      );
    }

    try {
      const [inv] = (await this.dataSource.query(
        `SELECT COALESCE(SUM(amount_minor) FILTER (WHERE UPPER(COALESCE(payment_status, '')) = 'PAID'), 0)::text AS paid_minor,
                COALESCE(SUM(amount_minor), 0)::text AS total_minor
         FROM public.superadmin_billing_invoices
         WHERE deleted_at IS NULL
           AND ($1::uuid IS NULL OR library_id = $1::uuid)
           AND ($2::timestamptz IS NULL OR created_at >= $2::timestamptz)
           AND ($3::timestamptz IS NULL OR created_at <= $3::timestamptz)`,
        [filter.libraryId ?? null, filter.startDate ?? null, filter.endDate ?? null],
      )) as InvoiceTotalsRow[];

      return {
        paidMinor: String(inv?.paid_minor ?? '0'),
        totalMinor: String(inv?.total_minor ?? '0'),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsBillingReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        'Failed to aggregate billing invoice totals from PostgreSQL.',
      );
    }
  }
}
