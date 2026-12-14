// RESPONSIBILITY: Persistence layer for billing-outstanding-revenue-reports (write): parameterized PostgreSQL update for late fee penalties.
// FLOW: SuperadminBillingOutstandingRevenueReportsCommandService -> SuperadminBillingOutstandingRevenueReportsWriteRepository -> PostgreSQL (public.superadmin_billing_invoices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminOutstandingRevenueReportsInternalException,
  SuperadminOutstandingRevenueReportsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';

export interface AppliedLateFeeRecord {
  readonly invoiceId: string;
  readonly feeAmountInr: number;
  readonly updatedAmountInr: number;
  readonly updatedBalanceDueInr: number;
}

@Injectable()
export class SuperadminBillingOutstandingRevenueReportsWriteRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  async applyLateFee(invoiceId: string, feeAmountInr: number): Promise<AppliedLateFeeRecord> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is required for applying late fees',
      );
    }

    try {
      const rows = (await this.dataSource.query(
        `UPDATE public.superadmin_billing_invoices_records
         SET payload = jsonb_set(
               jsonb_set(
                 jsonb_set(
                   payload,
                   '{amount}',
                   to_jsonb(COALESCE((payload->>'amount')::numeric, 0) + $2)
                 ),
                 '{balanceDue}',
                 to_jsonb(COALESCE((payload->>'balanceDue')::numeric, COALESCE((payload->>'amount')::numeric, 0)) + $2)
               ),
               '{lateFeeApplied}',
               to_jsonb(COALESCE((payload->>'lateFeeApplied')::numeric, 0) + $2)
             ),
             updated_at = NOW()
         WHERE deleted_at IS NULL
           AND (id::text = $1 OR payload->>'id' = $1)
         RETURNING COALESCE(payload->>'id', id::text) AS invoice_id,
                   (payload->>'amount')::numeric AS updated_amount,
                   (payload->>'balanceDue')::numeric AS updated_balance_due`,
        [invoiceId, feeAmountInr],
      )) as Array<{
        invoice_id: string;
        updated_amount: string | number;
        updated_balance_due: string | number;
      }>;

      const updated = rows[0];
      if (!updated) {
        throw new SuperadminOutstandingRevenueReportsNotFoundException(
          `Invoice ${invoiceId} not found for late fee penalty`,
        );
      }

      return {
        invoiceId: String(updated.invoice_id),
        feeAmountInr,
        updatedAmountInr: Number(updated.updated_amount ?? 0),
        updatedBalanceDueInr: Number(updated.updated_balance_due ?? 0),
      };
    } catch (error: unknown) {
      if (
        error instanceof SuperadminOutstandingRevenueReportsNotFoundException ||
        error instanceof SuperadminOutstandingRevenueReportsInternalException
      ) {
        throw error;
      }
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'Failed to apply late fee penalty in PostgreSQL',
      );
    }
  }
}
