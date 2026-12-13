// RESPONSIBILITY: Persistence layer for billing-outstanding-revenue-reports (read): parameterized PostgreSQL data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryService -> SuperadminBillingOutstandingRevenueReportsReadRepository -> PostgreSQL (public.superadmin_billing_invoices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { OutstandingRevenueReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/contracts/core-contracts.stub.js';
import { SuperadminOutstandingRevenueReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';
import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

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
          invoiceId: String(p.id ?? r.id),
          dueDate: dueStr,
          daysOverdue,
          agingBucket,
          outstandingAmount: Number(p.balanceDue ?? p.amount ?? p.subtotal ?? 0),
          status,
        };
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminOutstandingRevenueReportsInternalException) throw error;
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'Failed to query outstanding revenue reports from PostgreSQL',
      );
    }
  }
}
