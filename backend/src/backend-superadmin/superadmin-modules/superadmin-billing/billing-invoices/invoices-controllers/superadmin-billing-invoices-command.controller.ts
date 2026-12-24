// RESPONSIBILITY: HTTP boundary of billing-invoices commands with RBAC guards, idempotency, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminBillingInvoicesCommandController

import { Body, Controller, HttpStatus, Param, Patch, Post, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesAutoGenerateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-auto-generate.service.js';
import { SuperadminBillingInvoicesCreditNoteIssueService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-credit-note-issue.service.js';
import { SuperadminBillingInvoicesInvoiceCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-create.service.js';
import { SuperadminBillingInvoicesInvoiceUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-update.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - billing-invoices')
@Controller([SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX, `api/v1/${SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX}`])
export class SuperadminBillingInvoicesCommandController {
  constructor(
    private readonly createService: SuperadminBillingInvoicesInvoiceCreateService,
    private readonly updateService: SuperadminBillingInvoicesInvoiceUpdateService,
    private readonly creditNoteService: SuperadminBillingInvoicesCreditNoteIssueService,
    private readonly failurePolicyService: SuperadminBillingInvoicesPaymentFailurePolicyUpdateService,
    private readonly autoGenerateService: SuperadminBillingInvoicesAutoGenerateService,
  ) {}

  @ApiOperation({ summary: 'POST billing-invoices (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Invoice created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid invoice payload.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate invoice number.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post()
  create(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.createService.execute(
      resolveVerifiedSuperadminActor(req),
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  @ApiOperation({ summary: 'PATCH billing-invoices (:invoiceId)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoice updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid update payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Invoice not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Revision mismatch.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Patch(':invoiceId')
  update(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('invoiceId') invoiceId: string,
    @Body() body: unknown,
  ) {
    return this.updateService.execute(
      resolveVerifiedSuperadminActor(req),
      invoiceId,
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  @ApiOperation({ summary: 'POST billing-invoices (credit-notes)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Credit note issued.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid credit note payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Invoice not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('credit-notes')
  issueCreditNote(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.creditNoteService.execute(
      resolveVerifiedSuperadminActor(req),
      body,
      req.headers?.['idempotency-key'] ?? req.headers?.['x-idempotency-key'],
    );
  }

  @ApiOperation({ summary: 'PUT billing-invoices (failure-policy)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Payment failure policy updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid failure policy payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Put('failure-policy')
  updateFailurePolicy(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.failurePolicyService.execute(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'POST billing-invoices (auto-generate recurring invoices from active subscriptions)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Idempotent auto-invoice job executed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid billingMonth payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('auto-generate')
  autoGenerate(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.autoGenerateService.execute(resolveVerifiedSuperadminActor(req), body);
  }
}
