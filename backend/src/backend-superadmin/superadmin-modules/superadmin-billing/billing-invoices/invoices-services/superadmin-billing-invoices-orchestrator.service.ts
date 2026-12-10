// RESPONSIBILITY: Application service for billing-invoices (orchestrator): orchestrates SuperadminBillingInvoicesInvoiceListQueryService, SuperadminBillingInvoicesInvoiceDetailQueryService, SuperadminBillingInvoicesInvoiceCreateService, SuperadminBillingInvoicesInvoiceUpdateService, SuperadminBillingInvoicesCreditNoteIssueService, SuperadminBillingInvoicesPaymentFailurePolicyUpdateService; owns no SQL (Rule 7).
// FLOW: registered in billing-invoices.module.ts -> SuperadminBillingInvoicesOrchestratorService -> SuperadminBillingInvoicesInvoiceListQueryService | SuperadminBillingInvoicesInvoiceDetailQueryService | SuperadminBillingInvoicesInvoiceCreateService | SuperadminBillingInvoicesInvoiceUpdateService | SuperadminBillingInvoicesCreditNoteIssueService | SuperadminBillingInvoicesPaymentFailurePolicyUpdateService

import { Injectable } from '@nestjs/common';

import { SuperadminBillingInvoicesCreditNoteIssueService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-credit-note-issue.service.js';
import { SuperadminBillingInvoicesInvoiceCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-create.service.js';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-detail-query.service.js';
import { SuperadminBillingInvoicesInvoiceListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-list-query.service.js';
import { SuperadminBillingInvoicesInvoiceUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-update.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';

import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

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

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: SuperadminBillingActorContext, filter: unknown) {
    return this.listQuery.execute(actor, filter);
  }

  /**
   * @description Executes detail operation.
   * @returns Operation result.
   */
  detail(actor: SuperadminBillingActorContext, invoiceId: string) {
    return this.detailQuery.execute(actor, invoiceId);
  }

  /**
   * @description Executes create operation.
   * @returns Operation result.
   */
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

  /**
   * @description Executes getFailurePolicy operation.
   * @returns Operation result.
   */
  getFailurePolicy(actor: SuperadminBillingActorContext) {
    return this.failurePolicyService.getPolicy(actor);
  }

  /**
   * @description Executes updateFailurePolicy operation.
   * @returns Operation result.
   */
  updateFailurePolicy(actor: SuperadminBillingActorContext, input: unknown) {
    return this.failurePolicyService.execute(actor, input);
  }
}
