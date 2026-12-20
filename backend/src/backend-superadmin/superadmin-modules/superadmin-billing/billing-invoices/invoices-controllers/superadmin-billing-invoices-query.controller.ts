// RESPONSIBILITY: HTTP boundary of billing-invoices queries with RBAC guards, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminBillingInvoicesQueryController

import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-detail-query.service.js';
import { SuperadminBillingInvoicesInvoiceListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-list-query.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - billing-invoices')
@Controller([SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX, `api/v1/${SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX}`])
export class SuperadminBillingInvoicesQueryController {
  constructor(
    private readonly listQuery: SuperadminBillingInvoicesInvoiceListQueryService,
    private readonly detailQuery: SuperadminBillingInvoicesInvoiceDetailQueryService,
    private readonly failurePolicyService: SuperadminBillingInvoicesPaymentFailurePolicyUpdateService,
  ) {}

  @ApiOperation({ summary: 'GET billing-invoices (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated billing invoices or RAG projection.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: Record<string, unknown>,
    @Query('format') format?: string,
  ) {
    if (format === 'rag') {
      return this.listQuery.execute(resolveVerifiedSuperadminActor(req), { ...query, format: 'rag' });
    }
    return this.listQuery.execute(resolveVerifiedSuperadminActor(req), query);
  }

  @ApiOperation({ summary: 'GET billing-invoices (failure-policy)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Platform payment failure policy.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get('failure-policy')
  getFailurePolicy(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.failurePolicyService.getPolicy(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET billing-invoices (libraries)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Registered library tenants for platform tax invoice creation.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get('libraries')
  listLibraries(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.listQuery.listLibraries(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET billing-invoices (:invoiceId)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Invoice detail and ledger entries.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Invoice not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get(':invoiceId')
  detail(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('invoiceId') invoiceId: string,
  ) {
    return this.detailQuery.execute(resolveVerifiedSuperadminActor(req), invoiceId);
  }
}
