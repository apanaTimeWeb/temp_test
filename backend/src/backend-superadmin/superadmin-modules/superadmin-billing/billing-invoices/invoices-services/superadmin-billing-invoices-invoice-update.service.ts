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
import { subtractAmountsExact } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import { SuperadminBillingInvoicesUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-invoice-update-request.dto.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesNotFoundException,
  SuperadminBillingInvoicesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { SuperadminBillingInvoicesResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-response.mapper.js';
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
      throw new SuperadminBillingInvoicesValidationException(parsed.error.message);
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
      if (
        typeof input.expectedRevision === 'number' &&
        input.expectedRevision !== existing.revision
      ) {
        throw new SuperadminBillingInvoicesConflictException(
          `BILLING.INVOICES.REVISION_MISMATCH:expected=${input.expectedRevision}:actual=${existing.revision}`,
        );
      }

      // Reject caller-manufactured Paid status, paidAmount, or webhookVerified without verified payment (ISSUE-070).
      if ((input.webhookVerified === true || input.status === 'Paid' || typeof input.paidAmount === 'number') && !existing.webhookVerified) {
        throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.PAYMENT_VERIFICATION_REQUIRED');
      }

      const paidAmount = existing.paidAmount;
      const balanceDue = subtractAmountsExact(existing.amount, paidAmount);
      const nextRevision = existing.revision + 1;
      const now = new Date().toISOString();

      const updated: SuperadminBillingInvoiceRecord = Object.freeze({
        ...existing,
        status: input.status ?? existing.status,
        paidAmount,
        balanceDue,
        method: input.method ?? existing.method,
        gateway: input.gateway ?? existing.gateway,
        failureReason: input.failureReason ?? existing.failureReason,
        webhookVerified: existing.webhookVerified,
        revision: nextRevision,
        updatedAt: now,
      });

      const persistedDurably = await this.repository.saveWithAuditAndOutboxAsync({
        record: updated,
        expectedRevision: existing.revision,
        actorId: actor.actorId,
        actorRole: actor.roleId,
        operation: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_UPDATED,
        entityType: 'billing_invoice',
        payload: { revision: nextRevision, status: updated.status, libraryId: existing.libraryId },
      });
      if (!persistedDurably) {
        await (this.audit ?? this.stubs.audit).record({
          actor,
          operation: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_UPDATED,
          resourceId: existing.id,
          payload: { revision: nextRevision, status: updated.status },
        });
        await (this.outbox ?? this.stubs.outbox).publish(
          SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_UPDATED,
          existing.id,
          { revision: nextRevision },
        );
      }

      return this.responseMapper.toCommandResponse({
        operation: 'update',
        invoice: updated,
        idempotencyKey: key,
        eventType: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_UPDATED,
      });
    }, payloadHash);
  }
}
