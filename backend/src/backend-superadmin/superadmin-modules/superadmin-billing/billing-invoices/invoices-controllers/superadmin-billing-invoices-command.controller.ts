// RESPONSIBILITY: HTTP boundary of billing-invoices: serves POST /superadmin/billing/invoices, PATCH /superadmin/billing/invoices/:invoiceId, POST /superadmin/billing/invoices/credit-notes, PUT /superadmin/billing/invoices/failure-policy; verifies the actor via guards and delegates to SuperadminBillingInvoicesInvoiceCreateService, SuperadminBillingInvoicesInvoiceUpdateService, SuperadminBillingInvoicesCreditNoteIssueService, SuperadminBillingInvoicesPaymentFailurePolicyUpdateService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminBillingInvoicesCommandController -> SuperadminBillingInvoicesInvoiceCreateService | SuperadminBillingInvoicesInvoiceUpdateService | SuperadminBillingInvoicesCreditNoteIssueService | SuperadminBillingInvoicesPaymentFailurePolicyUpdateService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Param, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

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
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - billing-invoices')
@Controller([SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX, `api/v1/${SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX}`])
export class SuperadminBillingInvoicesCommandController {
  constructor(
    private readonly createService: SuperadminBillingInvoicesInvoiceCreateService,
    private readonly updateService: SuperadminBillingInvoicesInvoiceUpdateService,
    private readonly creditNoteService: SuperadminBillingInvoicesCreditNoteIssueService,
    private readonly failurePolicyService: SuperadminBillingInvoicesPaymentFailurePolicyUpdateService,
  ) {}

  @ApiOperation({ summary: 'POST billing-invoices (root)' })
  @Post()
  create(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.createService.execute(
      this.extractActor(req),
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  @ApiOperation({ summary: 'PATCH billing-invoices (:invoiceId)' })
  @Patch(':invoiceId')
  update(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('invoiceId') invoiceId: string,
    @Body() body: unknown,
  ) {
    return this.updateService.execute(
      this.extractActor(req),
      invoiceId,
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  @ApiOperation({ summary: 'POST billing-invoices (credit-notes)' })
  @Post('credit-notes')
  issueCreditNote(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.creditNoteService.execute(
      this.extractActor(req),
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  @ApiOperation({ summary: 'PUT billing-invoices (failure-policy)' })
  @Put('failure-policy')
  updateFailurePolicy(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.failurePolicyService.execute(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
