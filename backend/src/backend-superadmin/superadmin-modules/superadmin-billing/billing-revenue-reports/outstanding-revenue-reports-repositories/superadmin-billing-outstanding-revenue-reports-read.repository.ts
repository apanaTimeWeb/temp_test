// RESPONSIBILITY: Persistence layer for billing-outstanding-revenue-reports (read): parameterized PostgreSQL data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryService -> SuperadminBillingOutstandingRevenueReportsReadRepository -> PostgreSQL (public.superadmin_billing_invoices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { OutstandingRevenueReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/contracts/core-contracts.stub.js';
import { SuperadminOutstandingRevenueReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';
import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

/**
 * Authoritative PostgreSQL read repository for outstanding revenue aging reports.
 */
@Injectable()
export class SuperadminBillingOutstandingRevenueReportsReadRepository
  implements OutstandingRevenueReadPort
{
  private records: OutstandingRevenueBucketRecord[] = [];
  private seededForOfflineTest = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * Seeds in-memory records for isolated unit tests when DataSource is not provided.
   */
  seed(records: readonly OutstandingRevenueBucketRecord[]): void {
    this.seededForOfflineTest = true;
    this.records = [...records];
  }

  /**
   * Lists outstanding/overdue invoices from PostgreSQL billing records with aging buckets.
   * Fails closed when DataSource is uninitialized or SQL queries fail.
   */
  async listOutstanding(): Promise<readonly OutstandingRevenueBucketRecord[]> {
    if (!this.dataSource) {
      if (this.seededForOfflineTest) {
        return this.records;
      }
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is required for outstanding revenue reports',
      );
    }
    if (!this.dataSource.isInitialized) {
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is not initialized for outstanding revenue reports',
      );
    }

    try {
      const rows = (await this.dataSource.query(
        `SELECT id::text AS id, payload, updated_at
         FROM public.superadmin_billing_invoices_records
         WHERE deleted_at IS NULL
           AND UPPER(COALESCE(payload->>'status', '')) IN ('OVERDUE', 'FAILED', 'PARTIALLY PAID', 'PENDING')
         ORDER BY updated_at DESC
         LIMIT 200`,
      )) as Array<{ id: string; payload: Record<string, unknown>; updated_at: string }>;

      const nowMs = Date.now();
      return rows.map((r) => {
        const p = r.payload ?? {};
        const dueStr = String(p.dueDate ?? r.updated_at ?? new Date().toISOString());
        const dueMs = Date.parse(dueStr);
        const daysOverdue = Number.isFinite(dueMs) ? Math.max(0, Math.floor((nowMs - dueMs) / 86_400_000)) : 0;
        const agingBucket: OutstandingRevenueBucketRecord['agingBucket'] =
          daysOverdue <= 7 ? '0-7d' : daysOverdue <= 30 ? '8-30d' : daysOverdue <= 60 ? '31-60d' : '60+d';
        const rawStatus = String(p.status ?? 'Overdue');
        const status: OutstandingRevenueBucketRecord['status'] =
          rawStatus === 'Failed' ? 'Failed' : rawStatus === 'Partially Paid' ? 'Partially Paid' : 'Overdue';

        return {
          libraryId: String(p.libraryId ?? r.id),
          tenant: String(p.tenant ?? 'Library Tenant'),
          invoiceId: String(p.invoiceNumber ?? p.id ?? r.id),
          dueDate: dueStr,
          daysOverdue,
          agingBucket,
          outstandingAmount: Number(p.balanceDue ?? p.amount ?? p.subtotal ?? 0),
          status,
          contact: String(p.email ?? p.contact ?? ''),
          phone: typeof p.phone === 'string' && p.phone.trim() ? p.phone.trim() : '',
        };
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminOutstandingRevenueReportsInternalException) throw error;
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'Failed to query outstanding revenue reports from PostgreSQL',
      );
    }
  }

  /**
   * Aggregates collected revenue and GST totals from non-deleted billing invoice records.
   */
  async getCollectedRevenueSummary(): Promise<{
    monthlyCollectionsInr: number;
    annualRevenueInr: number;
    annualGstInr: number;
  }> {
    if (!this.dataSource) {
      if (this.seededForOfflineTest) {
        return { monthlyCollectionsInr: 0, annualRevenueInr: 0, annualGstInr: 0 };
      }
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is required for outstanding revenue reports',
      );
    }
    if (!this.dataSource.isInitialized) {
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is not initialized for outstanding revenue reports',
      );
    }

    try {
      const [row] = (await this.dataSource.query(
        `SELECT
           COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('month', NOW()) AND UPPER(COALESCE(payload->>'status', '')) = 'PAID' THEN COALESCE((payload->>'amount')::numeric, 0) ELSE 0 END), 0)::float8 AS monthly_collected,
           COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('year', NOW()) AND UPPER(COALESCE(payload->>'status', '')) IN ('PAID', 'PARTIALLY PAID') THEN COALESCE((payload->>'paidAmount')::numeric, (payload->>'amount')::numeric, 0) ELSE 0 END), 0)::float8 AS annual_revenue,
           COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('year', NOW()) AND UPPER(COALESCE(payload->>'status', '')) IN ('PAID', 'PARTIALLY PAID') THEN COALESCE((payload->>'cgst')::numeric, 0) + COALESCE((payload->>'sgst')::numeric, 0) + COALESCE((payload->>'igst')::numeric, 0) ELSE 0 END), 0)::float8 AS annual_gst
         FROM public.superadmin_billing_invoices_records
         WHERE deleted_at IS NULL`,
      )) as Array<{ monthly_collected?: number; annual_revenue?: number; annual_gst?: number }>;

      return {
        monthlyCollectionsInr: Math.round(Number(row?.monthly_collected ?? 0)),
        annualRevenueInr: Math.round(Number(row?.annual_revenue ?? 0)),
        annualGstInr: Math.round(Number(row?.annual_gst ?? 0)),
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminOutstandingRevenueReportsInternalException) throw error;
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'Failed to aggregate collected revenue summary from PostgreSQL',
      );
    }
  }
}
