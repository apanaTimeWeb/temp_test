import { Injectable, Optional } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import {
  createBillingInvoicesCoreStubs,
  type BillingInvoicesAuditPort,
  type BillingInvoicesIdempotencyPort,
  type BillingInvoicesOutboxPort,
} from '../contracts/core-contracts.stub.ts';
import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '../invoices-constants/superadmin-billing-invoices-constants.ts';
import { SUPERADMIN_BILLING_INVOICES_EVENTS } from '../invoices-constants/superadmin-billing-invoices-events.constants.ts';
import { computeGstSplit } from '../invoices-domain/superadmin-billing-invoices-read-model.domain.ts';
import type { SuperadminBillingInvoicesCommandResponseDto } from '../invoices-dto/superadmin-billing-invoices-command-response.dto.ts';
import { SuperadminBillingInvoicesCreateRequestSchema } from '../invoices-dto/superadmin-billing-invoices-invoice-create-request.dto.ts';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesValidationException,
} from '../invoices-exceptions/superadmin-billing-invoices-exceptions.ts';
import { SuperadminBillingInvoicesResponseMapper } from '../invoices-mappers/superadmin-billing-invoices-response.mapper.ts';
import { SuperadminBillingInvoicesSearchRepository } from '../invoices-repositories/superadmin-billing-invoices-search.repository.ts';
import type {
  SuperadminBillingActorContext,
  SuperadminBillingInvoiceRecord,
} from '../invoices-types/superadmin-billing-invoices-types.ts';
import { SuperadminBillingInvoicesAuthorizationService } from './superadmin-billing-invoices-authorization.service.ts';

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
      throw new SuperadminBillingInvoicesValidationException(parsed.error.message);
    }

    const input = parsed.data;
    const payloadHash = createHash('sha256').update(JSON.stringify(input)).digest('hex').slice(0, 16);
    const key = idempotencyKey?.trim() ? `${idempotencyKey.trim()}:${payloadHash}` : `${input.invoiceId}:${randomUUID()}`;
    const runner = this.idempotency ?? this.stubs.idempotency;

    return runner.execute(key, 'billing.invoices.create', async () => {
      if (this.repository.findByIdOrNumber(input.invoiceId)) {
        throw new SuperadminBillingInvoicesConflictException(
          `BILLING.INVOICES.DUPLICATE_NUMBER:${input.invoiceId}`,
        );
      }

      const tax = computeGstSplit({
        subtotal: input.subtotal,
        discount: input.discount,
        taxType: input.taxType,
      });
      const now = new Date().toISOString();
      const paidAmount = input.status === 'Paid' ? tax.totalAmount : 0;
      const balanceDue = Math.max(0, Math.round((tax.totalAmount - paidAmount) * 100) / 100);
      const id = randomUUID();

      const record: SuperadminBillingInvoiceRecord = Object.freeze({
        id,
        invoiceNumber: input.invoiceId,
        libraryId: input.libraryId ?? randomUUID(),
        tenant: input.tenant,
        legalName: input.legalName,
        billingAddress: input.billingAddress,
        cityStatePin: input.cityStatePin,
        date: now.slice(0, 10),
        amount: tax.totalAmount,
        subtotal: input.subtotal,
        discount: input.discount,
        cgst: tax.cgst,
        sgst: tax.sgst,
        igst: tax.igst,
        taxType: input.taxType,
        status: input.status,
        method: input.method,
        gateway: input.gateway ?? 'Razorpay',
        gst: input.gst ?? '27AABCU9603R1ZM',
        phone: input.phone,
        email: input.email,
        billingCycle: input.billingCycle,
        paidAmount,
        balanceDue,
        retryCount: 0,
        webhookVerified: input.status === 'Paid',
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

      this.repository.save(record);

      await (this.audit ?? this.stubs.audit).record({
        actor,
        operation: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_CREATED,
        resourceId: id,
        payload: { invoiceNumber: record.invoiceNumber, amount: record.amount },
      });
      await (this.outbox ?? this.stubs.outbox).publish(
        SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_CREATED,
        id,
        { invoiceNumber: record.invoiceNumber, revision: 0 },
      );

      return this.responseMapper.toCommandResponse({
        operation: 'create',
        invoice: record,
        idempotencyKey: key,
        eventType: SUPERADMIN_BILLING_INVOICES_EVENTS.INVOICE_CREATED,
      });
    });
  }
}
