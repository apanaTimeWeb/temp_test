// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Headers, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {
  SUPERADMIN_BILLING_INVOICES_PERMISSIONS,
  SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesCreditNoteIssueService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-credit-note-issue.service.js';
import { SuperadminBillingInvoicesInvoiceCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-create.service.js';
import { SuperadminBillingInvoicesInvoiceUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-update.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';
import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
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
