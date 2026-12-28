// RESPONSIBILITY: Application service for billing-invoices (invoice create): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper, BillingInvoicesIdempotencyPort, BillingInvoicesAuditPort, BillingInvoicesOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminBillingInvoicesCommandController | SuperadminBillingInvoicesOrchestratorService -> SuperadminBillingInvoicesInvoiceCreateService -> SuperadminBillingInvoicesAuthorizationService | SuperadminBillingInvoicesSearchRepository | SuperadminBillingInvoicesResponseMapper | BillingInvoicesIdempotencyPort | BillingInvoicesAuditPort | BillingInvoicesOutboxPort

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
import { computeGstSplit } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import { SuperadminBillingInvoicesCreateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-invoice-create-request.dto.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { SuperadminBillingInvoicesResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-response.mapper.js';
import { formatZodValidationMessage } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';

import type { SuperadminBillingInvoicesCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-command-response.dto.js';
import type {
  SuperadminBillingActorContext,
  SuperadminBillingInvoiceRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

/**
 * superadmin-billing-invoices-invoice-create.service implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesInvoiceCreateService {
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
    rawInput: unknown,
    idempotencyKey?: string,
  ): Promise<SuperadminBillingInvoicesCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.CREATE);
    const parsed = SuperadminBillingInvoicesCreateRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBillingInvoicesValidationException(formatZodValidationMessage(parsed.error));
    }

    const input = parsed.data;
    const payloadHash = createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 16);
    const key = idempotencyKey?.trim() || `${input.invoiceId}:${randomUUID()}`;
    const runner: BillingInvoicesIdempotencyPort =
      this.idempotency ??
      (this.repository.hasInitializedDataSource()
        ? { execute: async (_k, _s, work) => work() }
        : this.stubs.idempotency);

    return runner.execute(key, 'billing.invoices.create', async () => {
      if (await this.repository.findByIdOrNumberAsync(input.invoiceId)) {
        throw new SuperadminBillingInvoicesConflictException(
          `BILLING.INVOICES.DUPLICATE_NUMBER:${input.invoiceId}`,
        );
      }

      const gstRates = await this.repository.getGstTaxRatesAsync();
      const tax = computeGstSplit({
        subtotal: input.subtotal,
        discount: input.discount,
        taxType: input.taxType,
        ...gstRates,
      });
      const now = new Date().toISOString();
      // Reject Paid on creation explicitly instead of silently converting Paid -> Pending.
      if (input.status === 'Paid' || input.status === 'Partially Paid') {
        throw new SuperadminBillingInvoicesValidationException('BILLING.INVOICES.USE_MARK_PAID_AFTER_CREATE');
      }
      const initialStatus = input.status;
      const paidAmount = 0;
      const balanceDue = tax.totalAmount;
      const id = randomUUID();
      const resolvedLibraryId = input.libraryId ?? '';

      const record: SuperadminBillingInvoiceRecord = Object.freeze({
        id,
        invoiceNumber: input.invoiceId,
        libraryId: resolvedLibraryId,
        tenant: input.tenant,
        legalName: input.legalName,
        billingAddress: input.billingAddress,
        cityStatePin: input.cityStatePin,
        date: now.slice(0, 10),
        amount: tax.totalAmount,
        subtotal: input.subtotal,
        discount: input.discount,
        ...(input.promoCode ? { promoCode: input.promoCode } : {}),
        cgst: tax.cgst,
        sgst: tax.sgst,
        igst: tax.igst,
        taxType: input.taxType,
        status: initialStatus,
        method: input.method,
        gateway: input.gateway ?? 'Razorpay',
        gst: input.gst ?? '',
        phone: input.phone,
        email: input.email,
        billingCycle: input.billingCycle,
        paidAmount,
        balanceDue,
        retryCount: 0,
        webhookVerified: false,
        items: [
          {
            description: `${input.billingCycle} Platform Subscription`,
            quantity: 1,
            rate: input.subtotal,
            amount: input.subtotal,
            sacCode: '998314',
          },
        ],
        revision: 0,
        updatedAt: now,
      });

      const saveParams = {
        record,
        actorId: actor.actorId,
        actorRole: actor.roleId,
        operation: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_CREATED,
        entityType: 'billing_invoice',
        payload: { invoiceNumber: record.invoiceNumber, amount: record.amount, libraryId: record.libraryId },
      };
      const persistedDurably = await this.repository.saveWithAuditAndOutboxAsync(saveParams);
      const effectiveRecord = saveParams.record;
      if (!persistedDurably) {
        await (this.audit ?? this.stubs.audit).record({
          actor,
          operation: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_CREATED,
          resourceId: id,
          payload: { invoiceNumber: effectiveRecord.invoiceNumber, amount: effectiveRecord.amount },
        });
        await (this.outbox ?? this.stubs.outbox).publish(
          SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_CREATED,
          id,
          { invoiceNumber: effectiveRecord.invoiceNumber, revision: 0 },
        );
      }

      return this.responseMapper.toCommandResponse({
        operation: 'create',
        invoice: effectiveRecord,
        idempotencyKey: key,
        eventType: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_CREATED,
      });
    }, payloadHash);
  }
}
