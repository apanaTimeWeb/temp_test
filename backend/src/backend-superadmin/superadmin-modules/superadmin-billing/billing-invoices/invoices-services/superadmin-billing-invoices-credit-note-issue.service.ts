// RESPONSIBILITY: Application service for billing-invoices (credit note issue): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper, BillingInvoicesIdempotencyPort, BillingInvoicesAuditPort, BillingInvoicesOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminBillingInvoicesCommandController | SuperadminBillingInvoicesOrchestratorService -> SuperadminBillingInvoicesCreditNoteIssueService -> SuperadminBillingInvoicesAuthorizationService | SuperadminBillingInvoicesSearchRepository | SuperadminBillingInvoicesResponseMapper | BillingInvoicesIdempotencyPort | BillingInvoicesAuditPort | BillingInvoicesOutboxPort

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
import { SuperadminBillingInvoicesCreditNoteIssueSchema } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-credit-note-issue-request.dto.js';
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
 * superadmin-billing-invoices-credit-note-issue.service implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesCreditNoteIssueService {
  private readonly stubs = createBillingInvoicesCoreStubs();

  constructor(
    private readonly auth: SuperadminBillingInvoicesAuthorizationService,
    private readonly repository: SuperadminBillingInvoicesSearchRepository,
    private readonly responseMapper: SuperadminBillingInvoicesResponseMapper,
    @Optional() private readonly idempotency?: BillingInvoicesIdempotencyPort,
    @Optional() private readonly audit?: BillingInvoicesAuditPort,
    @Optional() private readonly outbox?: BillingInvoicesOutboxPort,
    @Optional() private readonly creditNoteRepo?: SuperadminBillingInvoicesCreditNoteAndPaymentRepository,
  ) {}

  async execute(
    actor: SuperadminBillingActorContext,
    rawInput: unknown,
    idempotencyKey?: string,
  ): Promise<SuperadminBillingInvoicesCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.CREDIT_NOTE_ISSUE);
    const parsed = SuperadminBillingInvoicesCreditNoteIssueSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBillingInvoicesValidationException(formatZodValidationMessage(parsed.error));
    }

    const input = parsed.data;
    const payloadHash = createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 16);
    const key = idempotencyKey?.trim() || `${input.invoiceId}:cn:${randomUUID()}`;
    const runner: BillingInvoicesIdempotencyPort =
      this.idempotency ??
      (this.repository.hasInitializedDataSource()
        ? { execute: async (_k, _s, work) => work() }
        : this.stubs.idempotency);

    return runner.execute(key, 'billing.invoices.credit_note', async () => {
      const existing = await this.repository.findByIdOrNumberAsync(input.invoiceId.trim());
      if (!existing) {
        throw new SuperadminBillingInvoicesNotFoundException(input.invoiceId);
      }
      if (
        typeof input.expectedRevision === 'number' &&
        input.expectedRevision !== existing.revision
      ) {
        throw new SuperadminBillingInvoicesConflictException(
          `BILLING.INVOICES.REVISION_MISMATCH:expected=${input.expectedRevision}:actual=${existing.revision}`,
        );
      }
      if (existing.status === 'Refunded') {
        throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.CREDIT_EXCEEDS_BALANCE_DUE');
      }
      const isPaidOrPartial = existing.status === 'Paid' || existing.status === 'Partially Paid';
      const maxCreditableMinor = isPaidOrPartial ? toMinorPaise(existing.amount) : toMinorPaise(existing.balanceDue);
      const creditMinor = toMinorPaise(input.creditAmount);
      if (creditMinor > toMinorPaise(existing.amount)) {
        throw new SuperadminBillingInvoicesValidationException(
          'BILLING.INVOICES.CREDIT_EXCEEDS_INVOICE_AMOUNT',
        );
      }
      if (creditMinor > maxCreditableMinor) {
        throw new SuperadminBillingInvoicesValidationException(
          'BILLING.INVOICES.CREDIT_EXCEEDS_BALANCE_DUE',
        );
      }

      const year = new Date().getFullYear();
      const creditNoteId = `CN-${year}-${randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`;
      const nextBalance = subtractAmountsExact(existing.balanceDue, input.creditAmount);
      const nextStatus: SuperadminBillingInvoiceRecord['status'] =
        isPaidOrPartial && creditMinor >= toMinorPaise(existing.paidAmount > 0 ? existing.paidAmount : existing.amount)
          ? 'Refunded'
          : !isPaidOrPartial && nextBalance === 0
            ? 'Refunded'
            : existing.status;
      const nextRevision = existing.revision + 1;
      const now = new Date().toISOString();

      const updated: SuperadminBillingInvoiceRecord = Object.freeze({
        ...existing,
        creditNoteId,
        balanceDue: nextBalance,
        status: nextStatus,
        revision: nextRevision,
        updatedAt: now,
      });

      const ledgerResult = this.creditNoteRepo
        ? await this.creditNoteRepo.issueCreditNoteWithLedgerTxAsync({
            record: updated,
            expectedRevision: existing.revision,
            creditNoteNumber: creditNoteId,
            creditAmountMinor: toMinorPaise(input.creditAmount),
            reason: input.reason,
            actorId: actor.actorId,
            actorRole: actor.roleId,
            operation: SUPERADMIN_BILLING_INVOICES_EVENTS.CREDIT_NOTE_ISSUED,
            entityType: 'billing_invoice',
            payload: { creditNoteId, creditAmount: input.creditAmount, reason: input.reason, libraryId: existing.libraryId },
          })
        : null;
      const persistedDurably = ledgerResult
        ? ledgerResult.persisted
        : await this.repository.saveWithAuditAndOutboxAsync({
            record: updated,
            expectedRevision: existing.revision,
            actorId: actor.actorId,
            actorRole: actor.roleId,
            operation: SUPERADMIN_BILLING_INVOICES_EVENTS.CREDIT_NOTE_ISSUED,
            entityType: 'billing_invoice',
            payload: { creditNoteId, creditAmount: input.creditAmount, reason: input.reason, libraryId: existing.libraryId },
          });
      const effectiveInvoice: SuperadminBillingInvoiceRecord =
        ledgerResult?.persisted && ledgerResult.status !== updated.status
          ? Object.freeze({ ...updated, status: ledgerResult.status })
          : updated;
      if (!persistedDurably) {
        if (this.creditNoteRepo) await this.repository.saveAsync(effectiveInvoice);
        await (this.audit ?? this.stubs.audit).record({
          actor,
          operation: SUPERADMIN_BILLING_INVOICES_EVENTS.CREDIT_NOTE_ISSUED,
          resourceId: existing.id,
          payload: { creditNoteId, creditAmount: input.creditAmount, reason: input.reason },
        });
        await (this.outbox ?? this.stubs.outbox).publish(
          SUPERADMIN_BILLING_INVOICES_EVENTS.CREDIT_NOTE_ISSUED,
          existing.id,
          { creditNoteId, revision: nextRevision },
        );
      }

      return this.responseMapper.toCommandResponse({
        operation: 'credit_note_issue',
        invoice: effectiveInvoice,
        idempotencyKey: key,
        eventType: SUPERADMIN_BILLING_INVOICES_EVENTS.CREDIT_NOTE_ISSUED,
      });
    }, payloadHash);
  }
}
