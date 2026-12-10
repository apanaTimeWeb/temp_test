// RESPONSIBILITY: Persistence layer for billing-outstanding-revenue-reports (read): parameterized PostgreSQL data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingOutstandingRevenueReportsQueryService -> SuperadminBillingOutstandingRevenueReportsReadRepository -> PostgreSQL (superadmin_billing_invoices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { OutstandingRevenueReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/contracts/core-contracts.stub.js';
import type { OutstandingRevenueBucketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-outstanding-revenue-reports/outstanding-revenue-reports-types/superadmin-billing-outstanding-revenue-reports-types.js';

/**
 * superadmin-billing-outstanding-revenue-reports-read.repository implementation.
 */
@Injectable()
export class SuperadminBillingOutstandingRevenueReportsReadRepository
  implements OutstandingRevenueReadPort
{
  private records: OutstandingRevenueBucketRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Seeds in-memory records for isolated unit tests when DataSource is not provided.
   * @returns Void.
   */
  seed(records: readonly OutstandingRevenueBucketRecord[]): void {
    this.records = [...records];
  }

  /**
   * @description Lists outstanding/overdue invoices from PostgreSQL billing records with aging buckets.
   * @returns Promise resolving to OutstandingRevenueBucketRecord[].
   */
  async listOutstanding(): Promise<readonly OutstandingRevenueBucketRecord[]> {
    if (!this.dataSource?.isInitialized) {
      return this.records;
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

      if (rows.length === 0 && this.records.length > 0) {
        return this.records;
      }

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
          outstandingAmount: Number(p.amount ?? p.subtotal ?? 0),
          status,
        };
      });
    } catch {
      return this.records;
    }
  }
}
