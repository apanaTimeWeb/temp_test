// RESPONSIBILITY: Persistence layer for billing-outstanding-revenue-reports (write): atomic late-fee penalty TX with revision increment, settled-status guard, and canonical outbox event (Rule 22, Rule 49).
// FLOW: CommandService -> WriteRepository -> PostgreSQL (superadmin_billing_invoices_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import {
  SuperadminOutstandingRevenueReportsConflictException,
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
    actor?: { actorId: string; actorRole: string; expectedRevision?: number },
  ): Promise<AppliedLateFeeRecord> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminOutstandingRevenueReportsInternalException(
        'PostgreSQL DataSource is required for applying late fees',
      );
    }

    try {
      return await this.dataSource.transaction(async (manager) => {
        const expectedRev = actor?.expectedRevision;
        const params = typeof expectedRev === 'number' ? [invoiceId, feeAmountInr, expectedRev] : [invoiceId, feeAmountInr];
        const revClause = typeof expectedRev === 'number' ? ' AND revision = $3' : '';
        const rows = extractReturningRows<{
          record_id: string;
          invoice_id: string;
          library_id?: string | null;
          updated_amount: string | number;
          updated_balance_due: string | number;
        }>(await manager.query(
          `UPDATE public.superadmin_billing_invoices_records
           SET amount = COALESCE(amount, 0) + $2,
               balance_due = CASE WHEN COALESCE(balance_due, 0) > 0 THEN balance_due + $2 ELSE COALESCE(amount, 0) + $2 END,
               late_fee_applied = COALESCE(late_fee_applied, 0) + $2,
               revision = COALESCE(revision, 0) + 1,
               updated_at = NOW()
           WHERE deleted_at IS NULL
             AND UPPER(status) NOT IN ('PAID', 'REFUNDED')
             AND (id::text = $1 OR invoice_number = $1)${revClause}
           RETURNING id::text AS record_id,
                     COALESCE(invoice_number, id::text) AS invoice_id,
                     NULLIF(library_id, '') AS library_id,
                     amount AS updated_amount,
                     balance_due AS updated_balance_due`,
          params,
        ));

        const updated = rows[0];
        if (!updated) {
          if (typeof expectedRev === 'number') {
            const exists = (await manager.query(
              `SELECT id FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL AND UPPER(status) NOT IN ('PAID', 'REFUNDED') AND (id::text = $1 OR invoice_number = $1) LIMIT 1`,
              [invoiceId],
            )) as Array<{ id?: string }>;
            if (exists.length > 0) {
              throw new SuperadminOutstandingRevenueReportsConflictException(
                `Invoice ${invoiceId} revision mismatch (expected ${expectedRev})`,
              );
            }
          }
          throw new SuperadminOutstandingRevenueReportsNotFoundException(
            `Invoice ${invoiceId} not found or already settled for late fee penalty`,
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
        const rawLibraryId =
          typeof updated.library_id === 'string' && UUID_V4_REGEX.test(updated.library_id) ? updated.library_id : null;
        let resolvedLibraryId: string | null = null;
        if (rawLibraryId) {
          const libRows = (await manager.query(
            `SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1`,
            [rawLibraryId],
          )) as Array<{ id?: string }>;
          resolvedLibraryId = libRows.length > 0 ? rawLibraryId : null;
        }

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, library_id
           )
           VALUES (gen_random_uuid(), $1, $2, $7, CURRENT_TIMESTAMP, 'SUCCESS', 'billing_invoice', $3, $4, $5::jsonb, $6)`,
          [
            resolvedActorId,
            actor?.actorRole ?? 'SUPERADMIN',
            updated.record_id,
            requestId,
            JSON.stringify(result),
            resolvedLibraryId,
            SUPERADMIN_BILLING_OUTSTANDING_REPORTS_EVENTS.LATE_FEE_APPLIED,
          ],
        );
        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           )
           VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
          [
            eventId,
            SUPERADMIN_BILLING_OUTSTANDING_REPORTS_EVENTS.LATE_FEE_APPLIED,
            resolvedAggregateId,
            JSON.stringify({ ...result, recordId: updated.record_id }),
          ],
        );

        return result;
      });
    } catch (error: unknown) {
      if (
        error instanceof SuperadminOutstandingRevenueReportsConflictException ||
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
