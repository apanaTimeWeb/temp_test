// RESPONSIBILITY: HTTP boundary of billing-invoices: serves GET /superadmin/billing/invoices, GET /superadmin/billing/invoices/failure-policy, GET /superadmin/billing/invoices/:invoiceId; verifies the actor via guards and delegates to SuperadminBillingInvoicesInvoiceListQueryService, SuperadminBillingInvoicesInvoiceDetailQueryService, SuperadminBillingInvoicesPaymentFailurePolicyUpdateService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminBillingInvoicesQueryController -> SuperadminBillingInvoicesInvoiceListQueryService | SuperadminBillingInvoicesInvoiceDetailQueryService | SuperadminBillingInvoicesPaymentFailurePolicyUpdateService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import {
  SUPERADMIN_BILLING_INVOICES_PERMISSIONS,
  SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-detail-query.service.js';
import { SuperadminBillingInvoicesInvoiceListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-list-query.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';

import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - billing-invoices')
@Controller([SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX, `api/v1/${SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX}`])
export class SuperadminBillingInvoicesQueryController {
  constructor(
    private readonly listQuery: SuperadminBillingInvoicesInvoiceListQueryService,
    private readonly detailQuery: SuperadminBillingInvoicesInvoiceDetailQueryService,
    private readonly failurePolicyService: SuperadminBillingInvoicesPaymentFailurePolicyUpdateService,
  ) {}

  @ApiOperation({ summary: 'GET billing-invoices (root)' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: Record<string, unknown>,
  
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.listQuery.execute(this.extractActor(req), query)).then((res) => ({ format: 'rag', data: res }));
    }
    return this.listQuery.execute(this.extractActor(req), query);
  }

  @ApiOperation({ summary: 'GET billing-invoices (failure-policy)' })
  @Get('failure-policy')
  getFailurePolicy(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.failurePolicyService.getPolicy(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET billing-invoices (:invoiceId)' })
  @Get(':invoiceId')
  detail(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('invoiceId') invoiceId: string,
  ) {
    return this.detailQuery.execute(this.extractActor(req), invoiceId);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
