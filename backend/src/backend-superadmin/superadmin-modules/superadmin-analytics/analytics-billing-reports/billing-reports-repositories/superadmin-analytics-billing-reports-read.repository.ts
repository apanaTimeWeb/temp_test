// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin billing analytics reports.
// FLOW: SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsReadRepository -> PostgreSQL (superadmin_billing_invoices)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

@Injectable()
export class SuperadminAnalyticsBillingReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Aggregates paid and total invoice minor units from superadmin_billing_invoices.
   * @returns Object containing paidMinor and totalMinor counts.
   */
  async getInvoiceTotals(): Promise<{ paidMinor: number; totalMinor: number }> {
    if (!this.dataSource?.isInitialized) return { paidMinor: 0, totalMinor: 0 };
    try {
      const [inv] = (await this.dataSource.query(
        `SELECT COALESCE(SUM(total_minor) FILTER (WHERE UPPER(status) = 'PAID'), 0)::bigint AS paid_minor,
                COALESCE(SUM(total_minor), 0)::bigint AS total_minor
         FROM public.superadmin_billing_invoices
         WHERE deleted_at IS NULL`,
      )) as Array<{ paid_minor?: string; total_minor?: string }>;
      return {
        paidMinor: Number(inv?.paid_minor ?? 0),
        totalMinor: Number(inv?.total_minor ?? 0),
      };
    } catch {
      return { paidMinor: 0, totalMinor: 0 };
    }
  }
}
