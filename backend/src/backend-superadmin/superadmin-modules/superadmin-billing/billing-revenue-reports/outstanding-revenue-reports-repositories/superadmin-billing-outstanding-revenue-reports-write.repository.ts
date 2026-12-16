// RESPONSIBILITY: Persistence layer for billing-outstanding-revenue-reports (write): parameterized PostgreSQL update for late fee penalties.
// FLOW: SuperadminBillingOutstandingRevenueReportsCommandService -> SuperadminBillingOutstandingRevenueReportsWriteRepository -> PostgreSQL (public.superadmin_billing_invoices_records)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminOutstandingRevenueReportsInternalException,
  SuperadminOutstandingRevenueReportsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface AppliedLateFeeRecord {
  readonly invoiceId: string;
  readonly feeAmountInr: number;
  readonly updatedAmountInr: number;
  readonly updatedBalanceDueInr: number;
}

@Injectable()
export class SuperadminBillingOutstandingRevenueReportsWriteRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  async applyLateFee(
    invoiceId: string,
    feeAmountInr: number,
    actor?: { actorId: string; actorRole: string },
  ): Promise<AppliedLateFeeRecord> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is required for applying late fees',
      );
    }

    try {
      return await this.dataSource.transaction(async (manager) => {
        const rows = (await manager.query(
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
             AND (id::text = $1 OR payload->>'id' = $1 OR invoice_number = $1 OR payload->>'invoiceNumber' = $1)
           RETURNING id::text AS record_id,
                     COALESCE(invoice_number, payload->>'invoiceNumber', payload->>'id', id::text) AS invoice_id,
                     NULLIF(payload->>'libraryId', '') AS library_id,
                     (payload->>'amount')::numeric AS updated_amount,
                     (payload->>'balanceDue')::numeric AS updated_balance_due`,
          [invoiceId, feeAmountInr],
        )) as Array<{
          record_id: string;
          invoice_id: string;
          library_id?: string | null;
          updated_amount: string | number;
          updated_balance_due: string | number;
        }>;

        const updated = rows[0];
        if (!updated) {
          throw new SuperadminOutstandingRevenueReportsNotFoundException(
            `Invoice ${invoiceId} not found for late fee penalty`,
          );
        }

        const result: AppliedLateFeeRecord = {
          invoiceId: String(updated.invoice_id),
          feeAmountInr,
          updatedAmountInr: Number(updated.updated_amount ?? 0),
          updatedBalanceDueInr: Number(updated.updated_balance_due ?? 0),
        };

        let resolvedActorId: string | null = null;
        if (actor?.actorId && UUID_V4_REGEX.test(actor.actorId)) {
          const userRows = (await manager.query(
            `SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
            [actor.actorId],
          )) as Array<{ id?: string }>;
          resolvedActorId = userRows.length > 0 ? actor.actorId : null;
        }

        const requestId = randomUUID();
        const eventId = randomUUID();
        const resolvedAggregateId = UUID_V4_REGEX.test(updated.record_id) ? updated.record_id : requestId;
        const resolvedLibraryId =
          typeof updated.library_id === 'string' && UUID_V4_REGEX.test(updated.library_id) ? updated.library_id : null;

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, library_id
           )
           VALUES (gen_random_uuid(), $1, $2, 'SUPERADMIN_BILLING_LATE_FEE_APPLIED', CURRENT_TIMESTAMP, 'SUCCESS', 'billing_invoice', $3, $4, $5::jsonb, $6)`,
          [resolvedActorId, actor?.actorRole ?? 'SUPERADMIN', updated.record_id, requestId, JSON.stringify(result), resolvedLibraryId],
        );
        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           )
           VALUES (gen_random_uuid(), $1, 'superadmin.billing.late_fee.applied', $2, $3::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
          [eventId, resolvedAggregateId, JSON.stringify({ ...result, recordId: updated.record_id })],
        );

        return result;
      });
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
