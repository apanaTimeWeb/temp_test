// RESPONSIBILITY: Atomic PostgreSQL persistence for manual offline Mark Paid verification and append-only credit note ledger records (Rule 7, Rule 39A).
// FLOW: InvoiceUpdateService | CreditNoteIssueService -> CreditNoteAndPaymentRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import {
  UUID_V4_REGEX,
  type InvoiceAuditOutboxMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import { writeAuditAndOutboxWithManager } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-tx.helpers.js';
import type { SuperadminBillingInvoiceRecord } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

@Injectable()
export class SuperadminBillingInvoicesCreditNoteAndPaymentRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDb(): DataSource | null {
    if (!this.dataSource) return null;
    if (!this.dataSource.isInitialized) {
      throw new SuperadminBillingInvoicesInternalException(
        'PostgreSQL DataSource is not initialized for billing invoices',
      );
    }
    return this.dataSource;
  }

  async markOfflinePaymentWithAuditAndOutboxAsync(
    params: Omit<InvoiceAuditOutboxMeta, 'resourceId'> & {
      record: SuperadminBillingInvoiceRecord;
      expectedRevision: number;
      paymentReference: string;
      verifiedBy: string;
    },
  ): Promise<boolean> {
    const ds = this.assertDb();
    if (!ds) return false;
    const { record } = params;
    const verifiedByUuid = UUID_V4_REGEX.test(params.verifiedBy) ? params.verifiedBy : null;
    try {
      await ds.transaction(async (manager) => {
        const updated = extractReturningRows<{ id?: string }>(await manager.query(
          `UPDATE public.superadmin_billing_invoices_records SET
             status = $2, method = $3, gateway = $4, paid_amount = $5, balance_due = $6,
             failure_reason = $7, webhook_verified = FALSE,
             payment_reference = $8, utr = $8, verified_at = CURRENT_TIMESTAMP, verified_by = $9::uuid,
             revision = $10, updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL AND revision = $11
           RETURNING id`,
          [
            record.id, record.status, record.method, record.gateway ?? null,
            Number(record.paidAmount), Number(record.balanceDue), record.failureReason ?? null,
            params.paymentReference, verifiedByUuid, Number(record.revision), params.expectedRevision,
          ],
        ));
        if (updated.length !== 1) {
          throw new SuperadminBillingInvoicesConflictException(
            `BILLING.INVOICES.REVISION_MISMATCH:expected=${params.expectedRevision}`,
          );
        }
        await writeAuditAndOutboxWithManager(manager, {
          actorId: params.actorId, actorRole: params.actorRole, operation: params.operation,
          entityType: params.entityType, resourceId: record.id, payload: params.payload,
        });
      });
      return true;
    } catch (error: unknown) {
      if (
        error instanceof SuperadminBillingInvoicesConflictException ||
        error instanceof SuperadminBillingInvoicesInternalException
      ) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to persist verified offline payment in PostgreSQL');
    }
  }

  async issueCreditNoteWithLedgerTxAsync(
    params: Omit<InvoiceAuditOutboxMeta, 'resourceId'> & {
      record: SuperadminBillingInvoiceRecord;
      expectedRevision: number;
      creditNoteNumber: string;
      creditAmountMinor: bigint;
      reason: string;
    },
  ): Promise<boolean> {
    const ds = this.assertDb();
    if (!ds) return false;
    const { record } = params;
    const issuedByUuid = UUID_V4_REGEX.test(params.actorId) ? params.actorId : null;
    try {
      await ds.transaction(async (manager) => {
        const updated = extractReturningRows<{ id?: string }>(await manager.query(
          `UPDATE public.superadmin_billing_invoices_records SET
             status = $2, balance_due = $3, credit_note_id = $4, revision = $5, updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL AND revision = $6
           RETURNING id`,
          [
            record.id, record.status, Number(record.balanceDue), params.creditNoteNumber,
            Number(record.revision), params.expectedRevision,
          ],
        ));
        if (updated.length !== 1) {
          throw new SuperadminBillingInvoicesConflictException(
            `BILLING.INVOICES.REVISION_MISMATCH:expected=${params.expectedRevision}`,
          );
        }
        await manager.query(
          `INSERT INTO public.superadmin_billing_credit_note_records (
             id, credit_note_number, invoice_id, library_id, amount_minor, currency, reason, issued_by, created_at
           ) VALUES ($1::uuid, $2, $3, $4, $5::bigint, 'INR', $6, $7::uuid, CURRENT_TIMESTAMP)`,
          [
            randomUUID(), params.creditNoteNumber, record.id, record.libraryId ?? '',
            params.creditAmountMinor.toString(), params.reason, issuedByUuid,
          ],
        );
        await writeAuditAndOutboxWithManager(manager, {
          actorId: params.actorId, actorRole: params.actorRole, operation: params.operation,
          entityType: params.entityType, resourceId: record.id, payload: params.payload,
        });
      });
      return true;
    } catch (error: unknown) {
      if (
        error instanceof SuperadminBillingInvoicesConflictException ||
        error instanceof SuperadminBillingInvoicesInternalException
      ) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to issue credit note ledger record in PostgreSQL');
    }
  }
}
