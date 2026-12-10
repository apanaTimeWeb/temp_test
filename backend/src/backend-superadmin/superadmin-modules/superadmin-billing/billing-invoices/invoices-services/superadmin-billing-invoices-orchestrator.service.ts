// RESPONSIBILITY: Superadmin application service for superadmin-billing-invoices-orchestrator.service.
// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';
import { SuperadminBillingInvoicesCreditNoteIssueService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-credit-note-issue.service.js';
import { SuperadminBillingInvoicesInvoiceCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-create.service.js';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-detail-query.service.js';
import { SuperadminBillingInvoicesInvoiceListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-list-query.service.js';
import { SuperadminBillingInvoicesInvoiceUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-update.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';

/**
 * superadmin-billing-invoices-orchestrator.service implementation.
 */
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
