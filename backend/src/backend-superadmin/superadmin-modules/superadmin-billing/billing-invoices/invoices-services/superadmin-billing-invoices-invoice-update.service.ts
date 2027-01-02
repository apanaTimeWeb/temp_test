// RESPONSIBILITY: Application service for billing-invoices (invoice update): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper, BillingInvoicesIdempotencyPort, BillingInvoicesAuditPort, BillingInvoicesOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminBillingInvoicesCommandController | SuperadminBillingInvoicesOrchestratorService -> SuperadminBillingInvoicesInvoiceUpdateService -> SuperadminBillingInvoicesAuthorizationService | SuperadminBillingInvoicesSearchRepository | SuperadminBillingInvoicesResponseMapper | BillingInvoicesIdempotencyPort | BillingInvoicesAuditPort | BillingInvoicesOutboxPort

import { createHash, randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import {
  createBillingInvoicesCoreStubs,
  type BillingInvoicesAuditPort,
  type BillingInvoicesIdempotencyPort,
  type BillingInvoicesOutboxPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/contracts/core-contracts.stub.js';
import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SUPERADMIN_BILLING_INVOICES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-events.constants.js';
import {
  subtractAmountsExact,
  toMinorPaise,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import { SuperadminBillingInvoicesUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-invoice-update-request.dto.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesNotFoundException,
  SuperadminBillingInvoicesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { SuperadminBillingInvoicesResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-response.mapper.js';
import { SuperadminBillingInvoicesCreditNoteAndPaymentRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-credit-note-and-payment.repository.js';
import { formatZodValidationMessage } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';

import type { SuperadminBillingInvoicesCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-command-response.dto.js';
import type {
  SuperadminBillingActorContext,
  SuperadminBillingInvoiceRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

/**
 * superadmin-billing-invoices-invoice-update.service implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesInvoiceUpdateService {
  private readonly stubs = createBillingInvoicesCoreStubs();

  constructor(
    private readonly auth: SuperadminBillingInvoicesAuthorizationService,
    private readonly repository: SuperadminBillingInvoicesSearchRepository,
    private readonly responseMapper: SuperadminBillingInvoicesResponseMapper,
    @Optional() private readonly idempotency?: BillingInvoicesIdempotencyPort,
    @Optional() private readonly audit?: BillingInvoicesAuditPort,
    @Optional() private readonly outbox?: BillingInvoicesOutboxPort,
    @Optional() private readonly paymentRepo?: SuperadminBillingInvoicesCreditNoteAndPaymentRepository,
  ) {}

  async execute(
    actor: SuperadminBillingActorContext,
    invoiceId: string,
    rawInput: unknown,
    idempotencyKey?: string,
  ): Promise<SuperadminBillingInvoicesCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.UPDATE);
    const parsed = SuperadminBillingInvoicesUpdateRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBillingInvoicesValidationException(formatZodValidationMessage(parsed.error));
    }

    const input = parsed.data;
    const payloadHash = createHash('sha256').update(JSON.stringify({ invoiceId, ...input })).digest('hex').slice(0, 16);
    const key = idempotencyKey?.trim() || `${invoiceId}:${randomUUID()}`;
    const runner: BillingInvoicesIdempotencyPort =
      this.idempotency ??
      (this.repository.hasInitializedDataSource()
        ? { execute: async (_k, _s, work) => work() }
        : this.stubs.idempotency);

    return runner.execute(key, 'billing.invoices.update', async () => {
      const existing = await this.repository.findByIdOrNumberAsync(invoiceId.trim());
      if (!existing) {
        throw new SuperadminBillingInvoicesNotFoundException(invoiceId);
      }
      const existingStatusUpper = String(existing.status ?? '').trim().toUpperCase();
      if (existingStatusUpper === 'REFUNDED' || existingStatusUpper === 'CANCELLED' || existingStatusUpper === 'VOID') {
        throw new SuperadminBillingInvoicesConflictException(
          `BILLING.INVOICES.TERMINAL_STATUS:${existing.status}`,
        );
      }
      if (
        typeof input.expectedRevision === 'number' &&
        input.expectedRevision !== existing.revision
      ) {
        throw new SuperadminBillingInvoicesConflictException(
          `BILLING.INVOICES.REVISION_MISMATCH:expected=${input.expectedRevision}:actual=${existing.revision}`,
        );
      }

      if (input.webhookVerified === true) {
        throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.PAYMENT_VERIFICATION_REQUIRED');
      }

      const wantsPaidTransition =
        input.status === 'Paid' || input.status === 'Partially Paid' || typeof input.paidAmount === 'number';
      const ref = input.paymentReference?.trim() ?? '';
      const isVerifiedOffline =
        wantsPaidTransition && input.offlinePaymentConfirmed === true && ref.length >= 3;

      if (wantsPaidTransition && !existing.webhookVerified && !isVerifiedOffline) {
        throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.PAYMENT_VERIFICATION_REQUIRED');
      }

      let paidAmount = existing.paidAmount;
      let nextStatus = input.status ?? existing.status;
      if (isVerifiedOffline) {
        const candidatePaid =
          typeof input.paidAmount === 'number' ? input.paidAmount : existing.amount;
        if (toMinorPaise(candidatePaid) <= toMinorPaise(existing.paidAmount)) {
          throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.PAID_AMOUNT_MUST_INCREASE');
        }
        if (toMinorPaise(candidatePaid) > toMinorPaise(existing.amount)) {
          throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.OVERPAYMENT_NOT_ALLOWED');
        }
        paidAmount = candidatePaid;
        nextStatus = subtractAmountsExact(existing.amount, paidAmount) === 0 ? 'Paid' : 'Partially Paid';
      }
      const balanceDue = subtractAmountsExact(existing.amount, paidAmount);
      if (nextStatus === 'Paid' && toMinorPaise(balanceDue) > 0n) {
        throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.BALANCE_DUE_NOT_ZERO');
      }
      const nextRevision = existing.revision + 1;
      const now = new Date().toISOString();
      const eventType = isVerifiedOffline
        ? SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_MARKED_PAID
        : SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_UPDATED;

      const updated: SuperadminBillingInvoiceRecord = Object.freeze({
        ...existing,
        status: nextStatus,
        paidAmount,
        balanceDue,
        method: input.method ?? existing.method,
        gateway: input.gateway ?? existing.gateway,
        failureReason: input.failureReason ?? existing.failureReason,
        webhookVerified: existing.webhookVerified,
        ...(isVerifiedOffline ? { paymentReference: ref, utr: ref, verifiedAt: now, verifiedBy: actor.actorId } : {}),
        revision: nextRevision,
        updatedAt: now,
      });

      const persistedDurably = isVerifiedOffline && this.paymentRepo
        ? await this.paymentRepo.markOfflinePaymentWithAuditAndOutboxAsync({
            record: updated, expectedRevision: existing.revision, paymentReference: ref, verifiedBy: actor.actorId,
            actorId: actor.actorId, actorRole: actor.roleId, operation: eventType, entityType: 'billing_invoice',
            payload: { revision: nextRevision, status: updated.status, paidAmount, balanceDue, paymentReference: ref, libraryId: existing.libraryId },
          })
        : await this.repository.saveWithAuditAndOutboxAsync({
            record: updated, expectedRevision: existing.revision, actorId: actor.actorId, actorRole: actor.roleId,
            operation: eventType, entityType: 'billing_invoice',
            payload: { revision: nextRevision, status: updated.status, libraryId: existing.libraryId },
          });
      if (!persistedDurably) {
        if (isVerifiedOffline) await this.repository.saveAsync(updated);
        await (this.audit ?? this.stubs.audit).record({ actor, operation: eventType, resourceId: existing.id, payload: { revision: nextRevision, status: updated.status, ...(isVerifiedOffline ? { paymentReference: ref, paidAmount } : {}) } });
        await (this.outbox ?? this.stubs.outbox).publish(eventType, existing.id, { revision: nextRevision });
      }

      return this.responseMapper.toCommandResponse({
        operation: isVerifiedOffline ? 'mark_paid' : 'update',
        invoice: updated,
        idempotencyKey: key,
        eventType,
      });
    }, payloadHash);
  }
}
