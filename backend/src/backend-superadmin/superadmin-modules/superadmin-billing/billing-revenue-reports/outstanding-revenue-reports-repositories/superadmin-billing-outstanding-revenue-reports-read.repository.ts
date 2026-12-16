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
        `SELECT id::text AS id, library_id, tenant, invoice_number, due_date, amount, balance_due, subtotal, status, email, contact, phone, updated_at
         FROM public.superadmin_billing_invoices_records
         WHERE deleted_at IS NULL
           AND UPPER(status) IN ('OVERDUE', 'FAILED', 'PARTIALLY PAID', 'PENDING')
         ORDER BY updated_at DESC
         LIMIT 200`,
      )) as Array<{
        id: string;
        library_id?: string | null;
        tenant?: string | null;
        invoice_number?: string | null;
        due_date?: string | null;
        amount?: string | number | null;
        balance_due?: string | number | null;
        subtotal?: string | number | null;
        status?: string | null;
        email?: string | null;
        contact?: string | null;
        phone?: string | null;
        updated_at: string;
      }>;

      const nowMs = Date.now();
      return rows.map((r) => {
        const dueStr = String(r.due_date ?? r.updated_at ?? new Date().toISOString());
        const dueMs = Date.parse(dueStr);
        const daysOverdue = Number.isFinite(dueMs) ? Math.max(0, Math.floor((nowMs - dueMs) / 86_400_000)) : 0;
        const agingBucket: OutstandingRevenueBucketRecord['agingBucket'] =
          daysOverdue <= 7 ? '0-7d' : daysOverdue <= 30 ? '8-30d' : daysOverdue <= 60 ? '31-60d' : '60+d';
        const rawStatus = String(r.status ?? 'Overdue');
        const status: OutstandingRevenueBucketRecord['status'] =
          rawStatus === 'Failed' ? 'Failed' : rawStatus === 'Partially Paid' ? 'Partially Paid' : 'Overdue';
        const balanceDueNum = Number(r.balance_due ?? 0);
        const amountNum = Number(r.amount ?? r.subtotal ?? 0);

        return {
          libraryId: String(r.library_id && r.library_id.trim() ? r.library_id : r.id),
          tenant: String(r.tenant && r.tenant.trim() ? r.tenant : 'Library Tenant'),
          invoiceId: String(r.invoice_number && r.invoice_number.trim() ? r.invoice_number : r.id),
          dueDate: dueStr,
          daysOverdue,
          agingBucket,
          outstandingAmount: balanceDueNum > 0 ? balanceDueNum : amountNum,
          status,
          contact: String(r.email ?? r.contact ?? ''),
          phone: typeof r.phone === 'string' && r.phone.trim() ? r.phone.trim() : '',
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
           COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('month', NOW()) AND UPPER(status) = 'PAID' THEN COALESCE(amount, 0) ELSE 0 END), 0)::float8 AS monthly_collected,
           COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('year', NOW()) AND UPPER(status) IN ('PAID', 'PARTIALLY PAID') THEN CASE WHEN COALESCE(paid_amount, 0) > 0 THEN paid_amount ELSE COALESCE(amount, 0) END ELSE 0 END), 0)::float8 AS annual_revenue,
           COALESCE(SUM(CASE WHEN updated_at >= DATE_TRUNC('year', NOW()) AND UPPER(status) IN ('PAID', 'PARTIALLY PAID') THEN COALESCE(cgst, 0) + COALESCE(sgst, 0) + COALESCE(igst, 0) ELSE 0 END), 0)::float8 AS annual_gst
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
