// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Headers, Param, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {
  SUPERADMIN_BILLING_INVOICES_PERMISSIONS,
  SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-detail-query.service.js';
import { SuperadminBillingInvoicesInvoiceListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-list-query.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';
import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_BILLING_INVOICES_ROUTE_PREFIX)
export class SuperadminBillingInvoicesQueryController {
  constructor(
    private readonly listQuery: SuperadminBillingInvoicesInvoiceListQueryService,
    private readonly detailQuery: SuperadminBillingInvoicesInvoiceDetailQueryService,
    private readonly failurePolicyService: SuperadminBillingInvoicesPaymentFailurePolicyUpdateService,
  ) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: Record<string, unknown>,
  
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.listQuery.execute(this.extractActor(headers), query)).then((res) => ({ format: 'rag', data: res }));
    }
    return this.listQuery.execute(this.extractActor(headers), query);
  }

  @Get('failure-policy')
  getFailurePolicy(@Headers() headers: Record<string, string | undefined>) {
    return this.failurePolicyService.getPolicy(this.extractActor(headers));
  }

  @Get(':invoiceId')
  detail(
    @Headers() headers: Record<string, string | undefined>,
    @Param('invoiceId') invoiceId: string,
  ) {
    return this.detailQuery.execute(this.extractActor(headers), invoiceId);
  }

  private extractActor(headers: Record<string, string | undefined>): SuperadminBillingActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_BILLING_INVOICES_PERMISSIONS.VIEW,
          SUPERADMIN_BILLING_INVOICES_PERMISSIONS.DETAIL,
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
