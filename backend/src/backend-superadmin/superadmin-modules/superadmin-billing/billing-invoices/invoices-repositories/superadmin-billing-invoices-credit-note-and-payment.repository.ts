// RESPONSIBILITY: Atomic PostgreSQL persistence for manual offline Mark Paid verification and append-only credit note ledger records (Rule 7, Rule 39A).
// FLOW: InvoiceUpdateService | CreditNoteIssueService -> CreditNoteAndPaymentRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import { toMinorPaise } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesInternalException,
  SuperadminBillingInvoicesValidationException,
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
  ): Promise<{ persisted: true; status: SuperadminBillingInvoiceRecord['status'] } | { persisted: false }> {
    const ds = this.assertDb();
    if (!ds) return { persisted: false };
    const { record } = params;
    const issuedByUuid = UUID_V4_REGEX.test(params.actorId) ? params.actorId : null;
    try {
      let effectiveStatus: SuperadminBillingInvoiceRecord['status'] = record.status;
      await ds.transaction(async (manager) => {
        // BILL-06: Lock invoice row FOR UPDATE and cap cumulative non-deleted credit notes at invoice amount.
        const lockedRows = (await manager.query(
          `SELECT id, amount, paid_amount, balance_due, status, revision
             FROM public.superadmin_billing_invoices_records
            WHERE id = $1 AND deleted_at IS NULL
            FOR UPDATE`,
          [record.id],
        )) as Array<{
          id?: string;
          amount?: string | number | null;
          paid_amount?: string | number | null;
          balance_due?: string | number | null;
          status?: string | null;
          revision?: number | string | null;
        }>;
        const locked = lockedRows[0];
        if (!locked || Number(locked.revision ?? -1) !== params.expectedRevision) {
          throw new SuperadminBillingInvoicesConflictException(
            `BILLING.INVOICES.REVISION_MISMATCH:expected=${params.expectedRevision}`,
          );
        }
        const statusUpper = String(locked.status ?? '').trim().toUpperCase();
        if (statusUpper === 'REFUNDED') {
          throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.CREDIT_EXCEEDS_BALANCE_DUE');
        }
        // superadmin_billing_credit_note_records is append-only (no deleted_at column).
        const creditedRows = (await manager.query(
          `SELECT COALESCE(SUM(amount_minor), 0)::text AS credited_minor
             FROM public.superadmin_billing_credit_note_records
            WHERE invoice_id = $1`,
          [record.id],
        )) as Array<{ credited_minor?: string | null }>;
        const existingCreditedMinor = BigInt(String(creditedRows[0]?.credited_minor ?? '0'));
        const invoiceCapMinor = toMinorPaise(Number(locked.amount ?? 0));
        const paidMinor = toMinorPaise(Number(locked.paid_amount ?? 0));
        const balanceMinor = toMinorPaise(Number(locked.balance_due ?? 0));
        const isPaidOrPartial = statusUpper === 'PAID' || statusUpper === 'PARTIALLY PAID';
        if (existingCreditedMinor + params.creditAmountMinor > invoiceCapMinor) {
          throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.CREDIT_EXCEEDS_INVOICE_AMOUNT');
        }
        if (!isPaidOrPartial && params.creditAmountMinor > balanceMinor) {
          throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.CREDIT_EXCEEDS_BALANCE_DUE');
        }
        const refundThreshold = invoiceCapMinor > 0n ? invoiceCapMinor : paidMinor;
        if (isPaidOrPartial && toMinorPaise(Number(record.balanceDue)) <= 0n && existingCreditedMinor + params.creditAmountMinor >= refundThreshold) {
          effectiveStatus = 'Refunded';
        }

        const updated = extractReturningRows<{ id?: string }>(await manager.query(
          `UPDATE public.superadmin_billing_invoices_records SET
             status = $2, balance_due = $3, credit_note_id = $4, revision = $5, updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL AND revision = $6
           RETURNING id`,
          [
            record.id, effectiveStatus, Number(record.balanceDue), params.creditNoteNumber,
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
          entityType: params.entityType, resourceId: record.id,
          payload: { ...params.payload, nextStatus: effectiveStatus },
        });
      });
      return { persisted: true, status: effectiveStatus };
    } catch (error: unknown) {
      if (
        error instanceof SuperadminBillingInvoicesConflictException ||
        error instanceof SuperadminBillingInvoicesValidationException ||
        error instanceof SuperadminBillingInvoicesInternalException
      ) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to issue credit note ledger record in PostgreSQL');
    }
  }
}
