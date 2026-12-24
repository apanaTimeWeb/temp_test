// RESPONSIBILITY: Persistence layer for billing-outstanding-revenue-reports (read): parameterized PostgreSQL aging queries with exact decimal sums (Rule 7, Rule 25, Rule 89).
// FLOW: QueryService -> ReadRepository -> PostgreSQL (public.superadmin_billing_invoices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { OutstandingRevenueReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/contracts/core-contracts.stub.js';
import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { SuperadminOutstandingRevenueReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';
import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

interface OutstandingRow {
  readonly id: string;
  readonly library_id?: string | null;
  readonly tenant?: string | null;
  readonly invoice_number?: string | null;
  readonly due_date?: string | null;
  readonly amount?: string | number | null;
  readonly balance_due?: string | number | null;
  readonly subtotal?: string | number | null;
  readonly status?: string | null;
  readonly email?: string | null;
  readonly contact?: string | null;
  readonly phone?: string | null;
  readonly updated_at?: string | Date | null;
}

function normalizeStatus(raw?: string | null): OutstandingRevenueBucketRecord['status'] {
  const upper = String(raw ?? 'OVERDUE').trim().toUpperCase();
  if (upper === 'FAILED') return 'Failed';
  if (upper === 'PARTIALLY PAID') return 'Partially Paid';
  return 'Overdue';
}

function toSafeDateString(primary?: string | null, fallback?: string | Date | null): string {
  const cleanPrimary = typeof primary === 'string' && primary.trim().length > 0 ? primary.trim() : '';
  if (cleanPrimary) return cleanPrimary;
  if (fallback instanceof Date) return Number.isNaN(fallback.getTime()) ? '' : fallback.toISOString();
  return typeof fallback === 'string' && fallback.trim().length > 0 ? fallback.trim() : '';
}

@Injectable()
export class SuperadminBillingOutstandingRevenueReportsReadRepository implements OutstandingRevenueReadPort {
  private records: OutstandingRevenueBucketRecord[] = [];
  private seededForOfflineTest = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  seed(records: readonly OutstandingRevenueBucketRecord[]): void {
    this.seededForOfflineTest = true;
    this.records = [...records];
  }

  private assertDbOrSeeded(): DataSource | null {
    if (!this.dataSource) {
      if (this.seededForOfflineTest) return null;
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is required for outstanding revenue reports',
      );
    }
    if (!this.dataSource.isInitialized) {
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is not initialized for outstanding revenue reports',
      );
    }
    return this.dataSource;
  }

  async listOutstanding(): Promise<readonly OutstandingRevenueBucketRecord[]> {
    const ds = this.assertDbOrSeeded();
    if (!ds) return this.records;

    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, library_id, tenant, invoice_number, due_date, amount, balance_due, subtotal, status, email, contact, phone, updated_at
         FROM public.superadmin_billing_invoices_records
         WHERE deleted_at IS NULL
           AND (
             UPPER(status) IN ('OVERDUE', 'FAILED', 'PARTIALLY PAID')
             OR (
               UPPER(status) = 'PENDING'
               AND due_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
               AND SUBSTRING(due_date FROM 1 FOR 10)::date < (TIMEZONE('UTC', NOW()))::date
             )
           )
         ORDER BY updated_at DESC
         LIMIT $1::int`,
        [SUPERADMIN_BILLING_OUTSTANDING_REPORTS_LIMITS.MAX_OUTSTANDING_ROWS],
      )) as OutstandingRow[];

      const nowMs = Date.now();
      return rows.map((r) => {
        const dueStr = toSafeDateString(r.due_date, r.updated_at);
        const dueMs = dueStr ? Date.parse(dueStr) : NaN;
        const daysOverdue = Number.isFinite(dueMs) ? Math.max(0, Math.floor((nowMs - dueMs) / 86_400_000)) : 0;
        const agingBucket: OutstandingRevenueBucketRecord['agingBucket'] =
          daysOverdue <= 7 ? '0-7d' : daysOverdue <= 30 ? '8-30d' : daysOverdue <= 60 ? '31-60d' : '60+d';
        const balanceDueNum = Number(r.balance_due ?? 0);
        const amountNum = Number(r.amount ?? r.subtotal ?? 0);

        return {
          libraryId: String(r.library_id && r.library_id.trim() ? r.library_id : r.id),
          tenant: String(r.tenant ?? '').trim(),
          invoiceId: String(r.invoice_number && r.invoice_number.trim() ? r.invoice_number : r.id),
          dueDate: dueStr,
          daysOverdue,
          agingBucket,
          outstandingAmount: balanceDueNum > 0 ? balanceDueNum : amountNum,
          status: normalizeStatus(r.status),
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

  async getCollectedRevenueSummary(): Promise<{
    monthlyCollectionsInr: number;
    annualRevenueInr: number;
    annualGstInr: number;
  }> {
    const ds = this.assertDbOrSeeded();
    if (!ds) {
      return { monthlyCollectionsInr: 0, annualRevenueInr: 0, annualGstInr: 0 };
    }

    try {
      const [row] = (await ds.query(
        `SELECT
           COALESCE(SUM(CASE
             WHEN (CASE WHEN invoice_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN SUBSTRING(invoice_date FROM 1 FOR 10)::date ELSE (TIMEZONE('UTC', updated_at))::date END) >= DATE_TRUNC('month', TIMEZONE('UTC', NOW()))::date
              AND UPPER(status) = 'PAID'
             THEN COALESCE(amount, 0) ELSE 0 END), 0)::numeric(18,2)::text AS monthly_collected,
           COALESCE(SUM(CASE
             WHEN (CASE WHEN invoice_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN SUBSTRING(invoice_date FROM 1 FOR 10)::date ELSE (TIMEZONE('UTC', updated_at))::date END) >= DATE_TRUNC('year', TIMEZONE('UTC', NOW()))::date
              AND UPPER(status) IN ('PAID', 'PARTIALLY PAID')
             THEN CASE WHEN COALESCE(paid_amount, 0) > 0 THEN paid_amount ELSE COALESCE(amount, 0) END ELSE 0 END), 0)::numeric(18,2)::text AS annual_revenue,
           COALESCE(SUM(CASE
             WHEN (CASE WHEN invoice_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN SUBSTRING(invoice_date FROM 1 FOR 10)::date ELSE (TIMEZONE('UTC', updated_at))::date END) >= DATE_TRUNC('year', TIMEZONE('UTC', NOW()))::date
              AND UPPER(status) IN ('PAID', 'PARTIALLY PAID')
             THEN COALESCE(cgst, 0) + COALESCE(sgst, 0) + COALESCE(igst, 0) ELSE 0 END), 0)::numeric(18,2)::text AS annual_gst
         FROM public.superadmin_billing_invoices_records
         WHERE deleted_at IS NULL`,
      )) as Array<{ monthly_collected?: string | number; annual_revenue?: string | number; annual_gst?: string | number }>;

      return {
        monthlyCollectionsInr: Number(row?.monthly_collected ?? 0),
        annualRevenueInr: Number(row?.annual_revenue ?? 0),
        annualGstInr: Number(row?.annual_gst ?? 0),
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminOutstandingRevenueReportsInternalException) throw error;
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'Failed to aggregate collected revenue summary from PostgreSQL',
      );
    }
  }
}
