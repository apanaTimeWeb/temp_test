import { Injectable } from '@nestjs/common';
import type { SuperadminBillingActorContext } from '../invoices-types/superadmin-billing-invoices-types.ts';
import { SuperadminBillingInvoicesCreditNoteIssueService } from './superadmin-billing-invoices-credit-note-issue.service.ts';
import { SuperadminBillingInvoicesInvoiceCreateService } from './superadmin-billing-invoices-invoice-create.service.ts';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from './superadmin-billing-invoices-invoice-detail-query.service.ts';
import { SuperadminBillingInvoicesInvoiceListQueryService } from './superadmin-billing-invoices-invoice-list-query.service.ts';
import { SuperadminBillingInvoicesInvoiceUpdateService } from './superadmin-billing-invoices-invoice-update.service.ts';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from './superadmin-billing-invoices-payment-failure-policy-update.service.ts';

@Injectable()
export class SuperadminBillingInvoicesOrchestratorService {
  constructor(
    private readonly listQuery: SuperadminBillingInvoicesInvoiceListQueryService,
    private readonly detailQuery: SuperadminBillingInvoicesInvoiceDetailQueryService,
    private readonly createService: SuperadminBillingInvoicesInvoiceCreateService,
    private readonly updateService: SuperadminBillingInvoicesInvoiceUpdateService,
    private readonly creditNoteService: SuperadminBillingInvoicesCreditNoteIssueService,
    private readonly failurePolicyService: SuperadminBillingInvoicesPaymentFailurePolicyUpdateService,
  ) {}

  list(actor: SuperadminBillingActorContext, filter: unknown) {
    return this.listQuery.execute(actor, filter);
  }

  detail(actor: SuperadminBillingActorContext, invoiceId: string) {
    return this.detailQuery.execute(actor, invoiceId);
  }

  create(actor: SuperadminBillingActorContext, input: unknown, idempotencyKey?: string) {
    return this.createService.execute(actor, input, idempotencyKey);
  }

  update(
    actor: SuperadminBillingActorContext,
    invoiceId: string,
    input: unknown,
    idempotencyKey?: string,
  ) {
    return this.updateService.execute(actor, invoiceId, input, idempotencyKey);
  }

  issueCreditNote(
    actor: SuperadminBillingActorContext,
    input: unknown,
    idempotencyKey?: string,
  ) {
    return this.creditNoteService.execute(actor, input, idempotencyKey);
  }

  getFailurePolicy(actor: SuperadminBillingActorContext) {
    return this.failurePolicyService.getPolicy(actor);
  }

  updateFailurePolicy(actor: SuperadminBillingActorContext, input: unknown) {
    return this.failurePolicyService.execute(actor, input);
  }
}
