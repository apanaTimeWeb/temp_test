import { Body, Controller, Headers, Param, Patch, Post, Put } from '@nestjs/common';
import {
  SUPERADMIN_BILLING_INVOICES_PERMISSIONS,
  SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX,
} from '../invoices-constants/superadmin-billing-invoices-constants.ts';
import { SuperadminBillingInvoicesCreditNoteIssueService } from '../invoices-services/superadmin-billing-invoices-credit-note-issue.service.ts';
import { SuperadminBillingInvoicesInvoiceCreateService } from '../invoices-services/superadmin-billing-invoices-invoice-create.service.ts';
import { SuperadminBillingInvoicesInvoiceUpdateService } from '../invoices-services/superadmin-billing-invoices-invoice-update.service.ts';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '../invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.ts';
import type { SuperadminBillingActorContext } from '../invoices-types/superadmin-billing-invoices-types.ts';

@Controller(SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX)
export class SuperadminBillingInvoicesCommandController {
  constructor(
    private readonly createService: SuperadminBillingInvoicesInvoiceCreateService,
    private readonly updateService: SuperadminBillingInvoicesInvoiceUpdateService,
    private readonly creditNoteService: SuperadminBillingInvoicesCreditNoteIssueService,
    private readonly failurePolicyService: SuperadminBillingInvoicesPaymentFailurePolicyUpdateService,
  ) {}

  @Post()
  create(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: unknown,
  ) {
    return this.createService.execute(
      this.extractActor(headers),
      body,
      headers['x-idempotency-key'],
    );
  }

  @Patch(':invoiceId')
  update(
    @Headers() headers: Record<string, string | undefined>,
    @Param('invoiceId') invoiceId: string,
    @Body() body: unknown,
  ) {
    return this.updateService.execute(
      this.extractActor(headers),
      invoiceId,
      body,
      headers['x-idempotency-key'],
    );
  }

  @Post('credit-notes')
  issueCreditNote(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: unknown,
  ) {
    return this.creditNoteService.execute(
      this.extractActor(headers),
      body,
      headers['x-idempotency-key'],
    );
  }

  @Put('failure-policy')
  updateFailurePolicy(
    @Headers() headers: Record<string, string | undefined>,
    @Body() body: unknown,
  ) {
    return this.failurePolicyService.execute(this.extractActor(headers), body);
  }

  private extractActor(headers: Record<string, string | undefined>): SuperadminBillingActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_BILLING_INVOICES_PERMISSIONS.CREATE,
          SUPERADMIN_BILLING_INVOICES_PERMISSIONS.UPDATE,
          SUPERADMIN_BILLING_INVOICES_PERMISSIONS.CREDIT_NOTE_ISSUE,
          SUPERADMIN_BILLING_INVOICES_PERMISSIONS.FAILURE_POLICY_UPDATE,
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      sessionId: headers['x-session-id'] ?? 'session-default',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
      requestId: headers['x-request-id'] ?? 'req-default',
    };
  }
}
